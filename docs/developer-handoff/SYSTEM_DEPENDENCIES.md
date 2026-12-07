# System dependencies

Versions below are what was actually observed, not guesses.

| Dependency | Required | Tested version | Where it comes from | Configuration |
|---|---|---|---|---|
| Bun | yes | 1.4.5 | `bun.sh` installer; `oven/bun:1.4.5-debian` in Docker | runtime for the app, tests and scripts |
| Node.js | yes for `node` scripts | v24.18.0 (manifest requires >= 22) | nodejs.org / version manager | not installed in the dev container |
| FFmpeg | yes (media/render) | 9.1-essentials (host), 7.1.6 Debian 13 (container) | ffmpeg.org / `apt install ffmpeg` | `HYPERFRAMES_FFMPEG_PATH` or PATH |
| FFprobe | yes (media/render) | same as FFmpeg | ships with FFmpeg | `HYPERFRAMES_FFPROBE_PATH` or PATH |
| Chrome / Chromium | yes (capture/render) | Chromium 156.0.8078.129 (container), chrome-headless-shell 158.0.8127.108 cache (host) | Google Chrome, distro Chromium, or `hyperframes browser ensure` | `HYPERFRAMES_BROWSER_PATH` / `CHROME_PATH` |
| Git | yes | 2.54.0 (Windows), 2.47.3 (container) | system | - |
| Docker + Compose | optional (Docker path) | Docker 29.5.3, Compose v5.1.4 | Docker Desktop / Engine | - |
| Rust + Cargo | optional (desktop build) | rust-version 1.77.2 declared in `apps/desktop/src-tauri/Cargo.toml`; not installed on this host | rustup | - |
| Python 3 | optional (speech/Parakeet tooling) | 3 (container `python3`) | system | `HYPERFRAMES_PYTHON` |

## Native library notes

- `sharp` 0.35.5, `onnxruntime-node` 1.21.1, `puppeteer` 25.8.0 are native/prebuilt
  npm dependencies installed by Bun; they need a supported OS/arch but no manual setup.
- Chromium in Docker needs shared memory: `shm_size: 2gb` in `compose.yaml`.
- Rendering is CPU-capable (software GPU); a GPU is not required.

## Not found in this repository

- **KinoCart**: no package, repository, version or purpose exists in the source.
  A case-insensitive search matched only embedded font data, not a tool. Nothing
  was invented for it.
- **External MCP servers**: none are started by the agent runtime. Studio uses
  the browser WebMCP polyfill (`@mcp-b/global` 5.0.1), which needs no server.
