# Windows setup

Commands for PowerShell. They use `npm.cmd` and `pnpm.cmd` because Windows can block the `.ps1` versions
with "running scripts is disabled".

Tested on Windows with Node.js 26.15.1, pnpm 10.34.9 and a BUSY Bar with HTTP API 29.1.0 over USB. Parts
that are not confirmed say so.

## Install

1. Install Node.js 24 or later and Git, then open a new PowerShell window:

   ```powershell
   winget install OpenJS.NodeJS.LTS
   winget install Git.Git
   ```

2. Connect the bar over USB, then build and install the app:

   ```powershell
   npm.cmd install -g pnpm
   cd $HOME
   git clone https://github.com/aohana182/busy_bar_claude.git
   cd busy_bar_claude
   pnpm.cmd install
   pnpm.cmd run build
   pnpm.cmd run app:install
   ```

   The build ends with `Done → dist\me.afonsojramos.usage.tgz`. If `app:install` fails after connecting, see
   [The upload fails](#the-upload-fails-with-terminated).

3. Check that the companion can read your usage. It should list `5h`, `7d` and, if your plan has it, a model
   such as `Fable`:

   ```powershell
   cd $HOME\busy_bar_claude\companion
   node src/cli.ts --print --once --providers claude
   ```

4. Send it to the bar, and leave the window open:

   ```powershell
   node src/cli.ts --providers claude
   ```

   It should print `sent usage for 1 account(s) to the bar`.

5. On the bar, open **APPS → AI Usage** and press **OK**.

## Run without a window

First check that step 4 prints `sent usage`: a hidden companion fails without showing anything. This starts it now
and at every sign-in. It has not been confirmed on a real PC yet.

```powershell
$vbs = "$([Environment]::GetFolderPath('Startup'))\busybar-usage.vbs"
@"
CreateObject("WScript.Shell").Run "node ""$HOME\busy_bar_claude\companion\src\cli.ts"" --providers claude", 0, False
"@ | Set-Content -Encoding ascii $vbs
wscript.exe $vbs
```

To stop it and remove it from startup:

```powershell
Remove-Item "$([Environment]::GetFolderPath('Startup'))\busybar-usage.vbs"
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object CommandLine -like '*busy_bar_claude*cli.ts*' | ForEach-Object { Stop-Process -Id $_.ProcessId }
```

Updates pause while the PC sleeps.

## Troubleshooting

### `Unsupported engine` warning

`wanted: {"node":">=24 <26"}` is only a warning. The build and the companion ran on Node.js 26.

### The build cannot resolve `#font-maps`

```text
Rolldown failed to resolve import "C:\...\font\maps\small.json" from "#font-maps"
```

`@busy-app/cli` 0.6.0 writes Windows paths into generated code without escaping the backslashes. This repository
patches it in `patches/`, and CI builds on Windows. If you see the error, your copy is older than the fix:

```powershell
git pull
pnpm.cmd install
pnpm.cmd run build
```

### The upload fails with `terminated`

```text
POST /api/apps/stage succeeded, but the connection closed before the response could be read: terminated:
Response body length does not match content-length header (UND_ERR_RES_CONTENT_LENGTH_MISMATCH)
```

The bar accepts the package, but `busy-cli` cannot read the reply, which holds the key for the install step.
Retrying did not help. `curl` read the same reply in full, so install with it from the repository's folder:

```powershell
cd $HOME\busy_bar_claude
$r = (curl.exe -sS -X POST -H "Expect:" -H "Content-Type: application/octet-stream" --data-binary "@dist/me.afonsojramos.usage.tgz" http://10.0.4.20/api/apps/stage) -join ""
"Reply: $r"
if ($r -match '"install_key"\s*:\s*(\d+)') { curl.exe -sS -i -X POST "http://10.0.4.20/api/apps/install?install_key=$($Matches[1])" } else { "No install key in the reply" }
```

`200 OK` at the end means it is installed. The cause is unknown: simulated bad replies gave the same results on
Node.js 24 and 26, so changing the Node.js version is not a known fix.

### The app is missing from the APPS menu

Ask the bar what is installed, then open the app directly:

```powershell
curl.exe -sS http://10.0.4.20/api/apps/list
curl.exe -sS -X POST "http://10.0.4.20/api/apps/launch?app_id=me.afonsojramos.usage"
```

If the list has `me.afonsojramos.usage` but the menu does not, restart the bar. If the list does not have it,
install it again.

### `sent usage ... with curl, because Node's request failed`

Nothing to fix. On some PCs Node.js cannot send to the bar although `curl` can, as with the upload above. The
companion then uses `curl`, and the message shows Node's error code.

### `could not reach the bar`

If the message is only `fetch failed`, your copy is older than the `curl` fallback: run `git pull` in the
repository's folder and start the companion again. Otherwise neither Node.js nor `curl` got through, and the message
shows both errors. Check the connection:

```powershell
Test-NetConnection 10.0.4.20 -Port 80
```

If it prints `TcpTestSucceeded : False`, reconnect the bar, or try another USB port or cable. Some cables only charge.

### The bar shows `stale`

No new numbers have arrived for over an hour. See what the companion reports:

```powershell
cd $HOME\busy_bar_claude\companion
node src/cli.ts --once --providers claude
```

If it prints `sent usage`, the running companion had stopped: start it again. A companion that was running during a
`git pull` uses the old code until it is restarted.

### `Claude: not set up on this machine, skipping`

Claude Code is not signed in on this PC. Being signed in to claude.ai in a browser does not count:

```powershell
npm.cmd install -g @anthropic-ai/claude-code
claude.cmd
```
