# Supported providers

The companion supports all 113 providers CodexBar supports, with the same requests and parsing.
For each one it tries CodexBar's sources in CodexBar's order:

- **API keys** from the provider's environment variable (CodexBar's names), the companion's
  config, or CodexBar's config (see [Configuration](../README.md#configuration)).
- **Local logins and files** your tools already have, such as Claude Code's Keychain item,
  `~/.codex/auth.json` or `~/.gemini/oauth_creds.json`. The companion only reads them. It never
  refreshes or rewrites a login another tool owns, because Claude and Codex rotate refresh tokens
  and a second refresher would sign your tools out; when such a token expires, the bar shows
  "sign in" until the tool next runs. Google logins (Gemini, Antigravity, Vertex AI) are the
  exception: their refresh tokens do not rotate, so an expired token is refreshed in memory.
- **The provider's CLI**, for providers whose usage comes from their own command (Kiro, Amp,
  Grok and others). These run at most every 5 minutes.
- **Browser sessions**: a `cookieHeader` saved in the companion's or CodexBar's config, or the
  cookies and localStorage of Chrome-family browsers, Firefox and Safari on this computer. Reading
  Chrome's cookies asks macOS for access to the browser's "Safe Storage" Keychain item once.
  Setting CodexBar's cookie source to Off for a provider turns this off.

A few checks cost money or are slow, so they run less often: Azure OpenAI and Doubao (each check
is a one-token model request) every 15 minutes, and AWS Bedrock (Cost Explorer charges per
request) every hour. Self-hosted gateways (LiteLLM, sub2api, Bifrost and others) need their
address in the provider's environment variable or `enterpriseHost` in the config; requests to
anything other than localhost or a private network must use HTTPS.

| Provider           | Id                 | Reads                                                   |
| ------------------ | ------------------ | ------------------------------------------------------- |
| Claude             | `claude`           | local login or files                                    |
| Codex              | `codex`            | local login or files                                    |
| Gemini             | `gemini`           | local login or files                                    |
| Copilot            | `copilot`          | API key                                                 |
| Kimi               | `kimi`             | API key, local login or files                           |
| z.ai               | `zai`              | API key, local login or files                           |
| MiniMax            | `minimax`          | API key                                                 |
| Synthetic          | `synthetic`        | API key                                                 |
| Warp               | `warp`             | API key                                                 |
| Kilo               | `kilo`             | API key, local login or files                           |
| Codebuff           | `codebuff`         | API key, local login or files                           |
| Ollama             | `ollama`           | API key                                                 |
| OpenRouter         | `openrouter`       | API key                                                 |
| DeepSeek           | `deepseek`         | API key                                                 |
| Moonshot           | `moonshot`         | API key                                                 |
| Venice             | `venice`           | API key                                                 |
| DeepInfra          | `deepinfra`        | API key                                                 |
| ElevenLabs         | `elevenlabs`       | API key                                                 |
| Abacus             | `abacus`           | browser session                                         |
| abliteration.ai    | `abliteration`     | API key                                                 |
| Aerostack          | `aerostack`        | API key                                                 |
| ai&                | `aiand`            | API key                                                 |
| Aixy               | `aixy`             | API key                                                 |
| Alibaba            | `alibaba`          | API key, browser session                                |
| Alibaba Token Plan | `alibabatokenplan` | its CLI, browser session                                |
| Amp                | `amp`              | API key, its CLI, browser session                       |
| Antigravity        | `antigravity`      | API key, local login or files, its CLI                  |
| Atlas Cloud        | `atlascloud`       | API key                                                 |
| Augment            | `augment`          | its CLI, browser session                                |
| Azure OpenAI       | `azureopenai`      | API key                                                 |
| Bedrock            | `bedrock`          | API key, its CLI                                        |
| Bifrost            | `bifrost`          | API key                                                 |
| Chatbox AI         | `chatbox`          | API key                                                 |
| Chutes             | `chutes`           | API key                                                 |
| Claude Platform    | `claudeplatform`   | browser session                                         |
| ClawRouter         | `clawrouter`       | API key                                                 |
| ClinePass          | `clinepass`        | API key, local login or files                           |
| CodeRabbit         | `coderabbit`       | its CLI                                                 |
| Command Code       | `commandcode`      | API key, browser session                                |
| Cosmic AI          | `cosmic`           | API key                                                 |
| Cursor             | `cursor`           | local login or files, browser session                   |
| Deepgram           | `deepgram`         | API key                                                 |
| Devin              | `devin`            | local login or files, browser session                   |
| DevPass            | `devpass`          | API key                                                 |
| Doubao             | `doubao`           | API key, its CLI                                        |
| Exa                | `exa`              | API key                                                 |
| Factory            | `factory`          | API key, local login or files, browser session          |
| fal                | `fal`              | API key                                                 |
| Fireworks          | `fireworks`        | API key                                                 |
| FLORA              | `flora`            | API key                                                 |
| Future AGI         | `futureagi`        | API key                                                 |
| GitKraken          | `gitkraken`        | API key                                                 |
| Grok               | `grok`             | API key, local login or files, its CLI, browser session |
| Groq               | `groq`             | API key, browser session                                |
| Helmcode           | `helmcode`         | browser session                                         |
| Hugging Face       | `huggingface`      | API key, local login or files, browser session          |
| Hyper              | `hyper`            | API key, browser session                                |
| IBM Bob            | `ibmbob`           | API key                                                 |
| JetBrains          | `jetbrains`        | local login or files                                    |
| Kiro               | `kiro`             | local login or files, its CLI                           |
| Langdock           | `langdock`         | browser session                                         |
| Linkup             | `linkup`           | API key                                                 |
| LiteLLM            | `litellm`          | API key                                                 |
| LithosAI           | `lithosai`         | browser session                                         |
| llmman             | `llmman`           | API key                                                 |
| LLM Proxy          | `llmproxy`         | API key                                                 |
| LongCat            | `longcat`          | browser session                                         |
| Manus              | `manus`            | browser session                                         |
| MiMo               | `mimo`             | local login or files, browser session                   |
| Mistral            | `mistral`          | browser session                                         |
| Munito             | `munito`           | API key                                                 |
| Muse Code          | `muse`             | local login or files, browser session                   |
| Muse               | `museai`           | browser session                                         |
| Neuralwatt         | `neuralwatt`       | API key                                                 |
| Notion             | `notion`           | local login or files, browser session                   |
| Nous               | `nous`             | API key, local login or files                           |
| OpenAI             | `openai`           | API key                                                 |
| OpenCode           | `opencode`         | local login or files, browser session                   |
| OpenCode Go        | `opencodego`       | API key, local login or files, browser session          |
| OpenDesign         | `opendesign`       | browser session                                         |
| Parallel           | `parallel`         | browser session                                         |
| Perplexity         | `perplexity`       | browser session                                         |
| Pi                 | `pi`               | local login or files                                    |
| Poe                | `poe`              | API key                                                 |
| Qoder              | `qoder`            | browser session                                         |
| Qwen Cloud         | `qwencloud`        | browser session                                         |
| Raycast            | `raycast`          | browser session                                         |
| Replicate          | `replicate`        | browser session                                         |
| Sail Research      | `sailresearch`     | API key                                                 |
| Sakana             | `sakana`           | browser session                                         |
| SiliconFlow        | `siliconflow`      | API key                                                 |
| Sofya              | `sofya`            | API key                                                 |
| Soniox             | `soniox`           | API key                                                 |
| StepFun            | `stepfun`          | API key, browser session                                |
| sub2api            | `sub2api`          | API key                                                 |
| T3 Chat            | `t3chat`           | browser session                                         |
| Tavily             | `tavily`           | API key                                                 |
| TinyApi            | `tinyapi`          | browser session                                         |
| Trae CN            | `traecn`           | browser session                                         |
| Tripo              | `tripo`            | API key                                                 |
| TypeSafe           | `typesafe`         | browser session                                         |
| v0                 | `v0`               | API key                                                 |
| Vercel             | `vercel`           | API key                                                 |
| Vertex AI          | `vertexai`         | local login or files, its CLI                           |
| Wayfinder          | `wayfinder`        | local service                                           |
| Windsurf           | `windsurf`         | local login or files, browser session                   |
| WorkBuddy          | `workbuddy`        | local login or files, browser session                   |
| xAI                | `xai`              | API key                                                 |
| X API              | `xapi`             | browser session                                         |
| xKiro              | `xkiro`            | API key                                                 |
| Zed                | `zed`              | local login or files, browser session                   |
| ZenMux             | `zenmux`           | API key                                                 |
| ZoomMate           | `zoommate`         | browser session                                         |

The ids match CodexBar's, so CodexBar's documentation for each provider describes the keys,
environment variables and settings it accepts.
