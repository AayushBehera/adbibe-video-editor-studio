# Dependency inventory

All workspace packages are `0.8.81` (`@adbibe/desktop` is `0.5.5`). External
versions are manifest ranges; the lockfile (`bun.lock`) pins the exact tree.
Installed values in parentheses were read from `node_modules` on this machine.

## Workspace packages (Bun workspaces: `packages/*`, `apps/*`)

| Package | Path | Role |
|---|---|---|
| `@hyperframes/agent-protocol` | `packages/agent-protocol` | Shared wire types/schemas |
| `@hyperframes/agent-runtime` | `packages/agent-runtime` | Agent loop, roles, provider catalog |
| `@hyperframes/cli` | `packages/cli` | `hyperframes` CLI (dev server, models, media) |
| `@hyperframes/core` | `packages/core` | Core composition model/runtime |
| `@hyperframes/engine` | `packages/engine` | Render engine (Chrome capture, FFmpeg) |
| `@hyperframes/lint` | `packages/lint` | Composition linting |
| `@hyperframes/parsers` | `packages/parsers` | HTML/GSAP parsing, export profiles |
| `@hyperframes/player` | `packages/player` | Preview player |
| `@hyperframes/producer` | `packages/producer` | Render orchestration/artifact transactions |
| `@hyperframes/sdk` | `packages/sdk` | Public SDK |
| `@hyperframes/shader-transitions` | `packages/shader-transitions` | Shader transitions |
| `@hyperframes/studio` | `packages/studio` | Studio web UI + Vite dev server |
| `@hyperframes/studio-server` | `packages/studio-server` | Studio API (Hono), editing/story/QA/media |
| `@adbibe/desktop` | `apps/desktop` | Tauri desktop shell (Rust 1.77.2+) |

## Key external dependencies (by owning package)

- agent-runtime: `@oh-my-pi/pi-ai`, `pi-catalog`, `pi-coding-agent` 19.1.1, `hono ^4`, `@hono/node-server ^2.0.5`, `linkedom ^0.18.12`, `tldts ^7.0.30`.
- engine: `puppeteer ^25.8.0`, `puppeteer-core ^25.8.0`, `hono ^4.6.0`, `@hono/node-server ^2.0.5`, `linkedom`.
- producer: `puppeteer ^25.2.1`, `puppeteer-core ^25.2.1`, `@fontsource/*` (12 families), `wawoff2 ^2.0.1`, `hono`, `postcss`.
- cli: `puppeteer-core ^25.10.0`, `@puppeteer/browsers ^3.2.2`, `sharp ^0.35.0` (0.35.5), `esbuild ^0.25.12`, `adm-zip`, `fontkit`, `postcss`, `prettier`, `hono`.
- studio-server: `hono ^4`, `sharp ^0.35.0`, `postcss`, `postcss-selector-parser`, `linkedom`.
- studio: React 19, Vite `^6.4.2` (6.4.4 in container), `@base-ui/react 1.7.0`, CodeMirror 6, `@mcp-b/global ^5.0.1` (5.0.1), `@xyflow/react`, `dockview-react 8.3.1`, `gsap ^3.13`, `i18next ^26`, `mediabunny`, `tailwindcss ^4.3.3`.
- parsers: `@babel/parser`, `acorn`, `acorn-walk`, `magic-string`, `recast`, `linkedom`.
- lint: `acorn`, `acorn-walk`, `htmlparser2`, `postcss`, `postcss-selector-parser`.
- core: `bpm-detective`, `@chenglou/pretext`, `linkedom`, `postcss`.
- shader-transitions: `html2canvas`.
- desktop (Tauri): Rust deps in `apps/desktop/src-tauri/Cargo.toml`; `rust-version = 1.77.2`.

## Dev/test infrastructure

`vitest 4.1.11`, `typescript 5.9.3`, `tsx 4.21.0`, `oxlint 1.64.0`, `oxfmt 0.41.0`,
`happy-dom 20.9.0`, `@types/node 25.0.10`, `yaml 2.9.0`, `@tauri-apps/cli 2.12.0`.

## Media / browser / external services

- FFmpeg/FFprobe: required for media inspection and render (see SYSTEM_DEPENDENCIES.md).
- Chrome/Chromium: required for capture; can be downloaded with `hyperframes browser ensure`.
- Optional speech models: `whisper.cpp` models under `~/.cache/hyperframes/whisper/models` (downloaded on first use), optional sherpa-onnx/Parakeet runtime.
- AI providers: optional; `GEMINI_API_KEY`, `GOOGLE_API_KEY`, `OPENROUTER_API_KEY`, Vertex service account. Without them AI features are `NOT_CONFIGURED`.
- MCP: no external MCP server; WebMCP tools are exposed in the browser by Studio via `@mcp-b/global`.

## Optional vs mandatory

Mandatory to start/render: Bun, FFmpeg/FFprobe, a browser, installed workspace deps.
Optional: Node.js (only for `node` scripts), Docker (Docker path), Rust (desktop build),
Python/speech models, AI provider keys, GPU.
