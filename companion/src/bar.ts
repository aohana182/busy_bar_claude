import { execFile } from "node:child_process";
import { BusyBar } from "@busy-app/busy-lib";
import type { Feed } from "./feed.ts";

/** Must match the id in src/appmeta/manifest.json; a test checks it. */
export const APP_ID = "me.afonsojramos.usage";
/** The app's private storage, which the app reads as /ext/data. */
export const FEED_PATH = `/ext/apps_data/js_apps/${APP_ID}/usage.json`;

export interface BarOptions {
  /** IP address, host name or URL. Over USB the bar is 10.0.4.20. */
  host: string;
  /** The bar's HTTP access password, when one is set. */
  password?: string;
}

const TIMEOUT_SECONDS = 10;

/** The first error code in a cause chain, such as "ECONNREFUSED". Codes, unlike messages, never quote a header. */
function errorCode(error: unknown): string {
  for (let current = error; current instanceof Error; current = current.cause) {
    const { code } = current as { code?: unknown };
    if (typeof code === "string") return code;
  }
  return "no error code";
}

/**
 * Writes the feed with curl. Everything goes through stdin as a curl config, because other processes
 * can read a command line and the password is in a header.
 */
function writeWithCurl(body: string, { host, password }: BarOptions): Promise<void> {
  const url = new URL("/api/storage/write", /^https?:\/\//.test(host) ? host : `http://${host}`);
  url.searchParams.set("path", FEED_PATH);
  const quote = (text: string) => `"${text.replace(/[\\"]/g, "\\$&").replaceAll("\n", "\\n").replaceAll("\r", "\\r")}"`;
  const config = [
    `url = ${quote(url.href)}`,
    `data-binary = ${quote(body)}`,
    `header = "Content-Type: application/octet-stream"`,
    // Stops curl from waiting for a "100 Continue" the bar may not send.
    `header = "Expect:"`,
    ...(password ? [`header = ${quote(`X-API-Token: ${password}`)}`] : []),
  ].join("\n");
  // -q must come first: it ignores the user's own curl config.
  const args = ["-q", "--silent", "--fail", "--noproxy", "*", "--max-time", String(TIMEOUT_SECONDS), "--config", "-"];
  return new Promise((resolve, reject) => {
    const child = execFile("curl", args, { windowsHide: true }, (error) => {
      if (error) reject(new Error(error.code === "ENOENT" ? "curl not found" : `curl error ${error.code}`));
      else resolve();
    });
    // curl can exit before it has read everything; its exit code already says why.
    child.stdin?.on("error", () => {});
    child.stdin?.end(config);
  });
}

/**
 * Writes the feed where the app reads it. On some computers Node's requests to the bar fail while
 * curl's work (see docs/windows.md), so a failed connection is tried again with curl.
 * Returns the error code that made it use curl, or null when it did not need to.
 */
export async function pushFeed(feed: Feed, options: BarOptions): Promise<string | null> {
  const body = JSON.stringify(feed);
  const bar = new BusyBar({
    addr: options.host,
    HTTPAccessPassword: options.password,
    timeout: TIMEOUT_SECONDS * 1000,
  });
  try {
    await bar.StorageWrite({ path: FEED_PATH, file: Buffer.from(body) });
    return null;
  } catch (error) {
    // The bar answered with an error, or did not answer in time: curl would get the same.
    if (!(error instanceof TypeError)) throw error;
    // A connection failure has a cause. Without one the request itself is invalid, such as a password with a
    // control character, and must not be sent another way.
    if (!(error.cause instanceof Error)) throw new TypeError("fetch failed");
    const code = errorCode(error);
    try {
      await writeWithCurl(body, options);
    } catch (curlError) {
      // Node's fetch errors can quote a header value, and the password travels in one, so only the code is shown.
      const detail = curlError instanceof Error ? curlError.message : "curl failed";
      throw new Error(`fetch failed (${code}), ${detail}`, { cause: curlError });
    }
    return code;
  }
}
