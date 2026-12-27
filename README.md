# AI Usage for BUSY Bar

See how much of your Claude session, weekly and per-model limits you have used, and when each one
resets, on a [BUSY Bar](https://busy.app).

[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue)](LICENSE)
![Requires Node 24](https://img.shields.io/badge/node-24-339933)

```text
Session  Week   Fable
16%      23%    15%
2h14m    2d19h  2d19h
```

This is a modified version of [afonsojramos/busybar-usage](https://github.com/afonsojramos/busybar-usage)
by Afonso Jorge Ramos. See [what is different](#differences-from-the-original).

## Features

- **Three Claude limits on one screen:** the current session, the week, and the weekly limit of a
  single model such as Fable.
- **Usage and reset time together:** green, amber from 70%, red from 90%, with a countdown to each reset.
- **Large session view:** an optional setting for the current session alone, in 10-pixel digits.
- **More than Claude:** [113 providers](docs/providers.md), including Codex, Gemini, Copilot and Cursor.
- **Logins stay on your computer:** only usage numbers, reset times and a short account label reach the bar.

## How it works

The project has two parts, and you need both:

| Part          | Runs on       | Does                                                                                             |
| ------------- | ------------- | ------------------------------------------------------------------------------------------------ |
| **App**       | the BUSY Bar  | Draws the latest usage it was sent                                                               |
| **Companion** | your computer | Reads your existing sign-ins, asks each provider for usage, and sends it to the bar every minute |

The bar cannot fetch your usage by itself. An always-on [hub](#use-a-hub-instead-of-a-computer) can
replace the companion.

## Requirements

- A BUSY Bar with firmware 1.4.1 or later, connected over USB for the first install
- [Node.js](https://nodejs.org) 24 or later
- [Vite+](https://viteplus.dev), which provides the `vp` command
- A computer signed in to the tools you want to track, such as Claude Code

## Quick start

On Windows, follow [Windows setup](docs/windows.md) instead.

1. Install the app on the bar:

   ```sh
   git clone https://github.com/aohana182/busy_bar_claude.git
   cd busy_bar_claude
   vp install
   vp run build
   vp run app:install
   ```

2. Check that the companion can read your usage. This prints it without sending it to the bar:

   ```sh
   cd companion
   vp run start --print --once --providers claude
   ```

3. Start the companion and leave it running:

   ```sh
   vp run start --providers claude
   ```

4. Open **AI Usage** from the bar's APPS menu.

## Usage

### Controls

| Control | Action        |
| ------- | ------------- |
| Wheel   | Change page   |
| OK      | Refresh now   |
| Back    | Leave the app |

With more than one account, pages change every 6 seconds.

### What each page shows

- **Three limits:** Claude, when the account has a weekly limit for a single model.
- **Two limits with the account's name:** other accounts, and any provider with two accounts signed
  in. A page without reset times shows bars.
- **`--` instead of a time:** that window has not started.

### App settings

| Setting                 | Default | Effect                                                                          |
| ----------------------- | ------- | ------------------------------------------------------------------------------- |
| **Hub URL**             | empty   | Reads usage from a [hub](#use-a-hub-instead-of-a-computer)                      |
| **Session only, large** | off     | Shows only the 5-hour session of Claude and Codex, unless another limit is full |
| **Uppercase text**      | off     | Draws labels in capitals                                                        |

## Configuration

### Companion options

| Option                 | Default     | Effect                                             |
| ---------------------- | ----------- | -------------------------------------------------- |
| `--host <address>`     | `10.0.4.20` | The bar's address; the default is the bar over USB |
| `--providers <ids>`    | all         | Comma-separated [provider ids](docs/providers.md)  |
| `--interval <seconds>` | `60`        | How often to update, at least 30                   |
| `--once`               | off         | Updates once and exits                             |
| `--print`              | off         | Prints the usage instead of sending it             |

To use Wi-Fi, turn on HTTP API access over Wi-Fi in the bar's web interface and pass its address with
`--host`. If you set a password there, put it in the `BUSYBAR_HTTP_PASSWORD` environment variable.

Without `--providers`, the companion checks every provider, which can include reading browser cookies
and prompt for Keychain access on macOS.

### API keys

Claude and Codex use your existing login. Providers that need a key look for it in this order:

1. The provider's environment variable, such as `OPENROUTER_API_KEY`
2. `~/.config/busybar-usage/config.json`
3. [CodexBar](https://github.com/steipete/CodexBar)'s config

```json
{
  "providers": {
    "openrouter": { "apiKey": "sk-or-..." },
    "litellm": { "apiKey": "sk-...", "enterpriseHost": "https://litellm.example.com" }
  }
}
```

The file holds secrets: keep it out of version control and run `chmod 600` on it.

### Use a hub instead of a computer

A [CLIProxyAPI](https://github.com/router-for-me/CLIProxyAPI) hub that serves `GET /usage` in the
[feed format](docs/feed-format.md) can feed the bar directly. Set its address as **Hub URL** in the
app's settings, for example `http://192.168.1.220:8318/usage`. If the hub and the companion report
the same account, the bar shows the more recent numbers.

## Troubleshooting

| You see                                | Cause and fix                                                                              |
| -------------------------------------- | ------------------------------------------------------------------------------------------ |
| `No usage yet` on the bar              | No usage has arrived. Start the companion and check its output                             |
| `sign in` on the bar                   | The login expired. Run that tool once, such as Claude Code, to renew it                    |
| `no access` on the bar                 | The Claude token came from `claude setup-token`, which cannot read usage. Sign in normally |
| `stale` on the bar                     | The numbers are over an hour old. Restart the companion                                    |
| `Hub offline` on the bar               | The bar cannot reach the Hub URL                                                           |
| `not set up on this machine, skipping` | The companion found no login or key for that provider                                      |
| `could not reach the bar`              | Check the USB connection, or `--host` and the HTTP API setting over Wi-Fi                  |
| Claude shows two limits, not three     | Your account's usage response has no weekly limit for a single model                       |

On Windows, see also [Windows troubleshooting](docs/windows.md#troubleshooting) for build, upload and connection errors.

### Known issues

- On Windows, `app:install` can fail with `terminated` after the bar accepts the package. The cause is unknown;
  [installing with `curl`](docs/windows.md#the-upload-fails-with-terminated) works.
- On some Windows PCs Node.js cannot send to the bar although `curl` can. The companion falls back to `curl`.
- `@busy-app/cli` 0.6.0 cannot build this app on Windows by itself. This repository patches it in `patches/`.

## Development

```sh
vp check            # format, lint and type-aware checks
vp run typecheck    # the app, its tests and the companion
vp test --run       # all tests
vp run build        # package the app into dist/
```

| Path         | Contents                                             |
| ------------ | ---------------------------------------------------- |
| `src/`       | The app, which runs in the bar's JerryScript runtime |
| `companion/` | The Node.js companion and its providers              |
| `docs/`      | Provider list, feed format and Windows setup         |

Read [AGENTS.md](AGENTS.md) before changing the app: it covers the runtime's lifecycle and memory limits.

## Differences from the original

Changed in December 2026:

- Claude's page shows three limits side by side, each with its reset time.
- The companion reads Claude's weekly limits for single models.
- Pages with one or two limits show the time to every reset, not only when a limit is full.
- The **Session only, large** setting is new.
- The app builds on Windows, and CI checks it.

The app id is unchanged, so installing this version replaces the original on the bar.

## Credits

- [Afonso Jorge Ramos](https://github.com/afonsojramos) wrote the original app and companion.
- [CodexBar](https://github.com/steipete/CodexBar) by Peter Steinberger (MIT) is the source of the provider requests.
- [busybar-limits](https://github.com/rbhbokka/busybar-limits) gave the idea of reading Claude Code's
  sign-in without refreshing it.

This is an unofficial project, not affiliated with BUSY, Anthropic or any provider listed.

## License

[GPL-3.0](LICENSE). Code from CodexBar and the BUSY Bar app template keeps its MIT notices in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
