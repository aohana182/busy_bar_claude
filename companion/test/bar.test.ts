import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "vite-plus/test";
import { FEED_PATH, pushFeed } from "../src/bar.ts";

// Quotes, backslashes and non-ASCII text must survive curl's config format.
const feed = {
  generated_at: "2026-11-13T14:23:09Z",
  accounts: [
    {
      provider: "claude",
      account: 'a "quoted" \\ näme\n',
      blocked: false,
      observed_at: "2026-11-13T14:04:39Z",
      windows: [],
    },
  ],
};
const password = 'p"a\\ss';

interface Seen {
  method?: string;
  path: string | null;
  token?: string | string[];
  body: string;
}

/** Runs a stand-in for the bar and returns what it was sent, by request. */
async function withBar(
  answer: RequestListener,
  use: (host: string) => Promise<void>,
  failsNode = true,
): Promise<Seen[]> {
  const seen: Seen[] = [];
  const server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      // busy-lib asks for the version before its first request.
      if (request.url === "/api/version" && !failsNode) {
        response.setHeader("Content-Type", "application/json").end('{"api_semver":"29.1.0"}');
        return;
      }
      seen.push({
        method: request.method,
        path: new URL(request.url ?? "/", "http://bar").searchParams.get("path"),
        token: request.headers["x-api-token"],
        body: Buffer.concat(chunks).toString("utf8"),
      });
      answer(request, response);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    await use(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
  return seen;
}

const fromCurl = (request: IncomingMessage) => request.headers["user-agent"]?.startsWith("curl/") === true;
const expected = { method: "POST", path: FEED_PATH, token: password, body: JSON.stringify(feed) };

test("sends the feed without curl when Node can reach the bar", async () => {
  const seen = await withBar(
    (_, response) => response.setHeader("Content-Type", "application/json").end('{"result":"OK"}'),
    async (host) => assert.equal(await pushFeed(feed, { host, password }), null),
    false,
  );
  assert.deepEqual(seen, [expected]);
});

test("sends the same request with curl when Node's fails", async () => {
  const seen = await withBar(
    (request, response) => {
      if (fromCurl(request)) response.end('{"result":"OK"}');
      else request.socket.destroy();
    },
    async (host) => assert.equal(typeof (await pushFeed(feed, { host, password })), "string"),
  );
  assert.deepEqual(seen.at(-1), expected);
});

test("reports both failures, without the password, when nothing gets through", async () => {
  await withBar(
    (request) => request.socket.destroy(),
    async (host) => {
      await assert.rejects(pushFeed(feed, { host, password }), (error: Error) => {
        assert.match(error.message, /^fetch failed \([^)]+\), curl error \d+$/);
        return !error.message.includes(password);
      });
    },
  );
});
