# Getting started

Two supported paths: Docker (recommended for handoff) or a native install.

## Path A - Docker (verified on Windows, Docker Desktop)

See [DOCKER_SETUP.md](./DOCKER_SETUP.md).

```sh
git clone https://github.com/AayushBehera/adbibe-video-editor-studio.git
cd adbibe-video-editor
cp .env.example .env
docker compose build
docker compose up
```

Open <http://127.0.0.1:5190>.

## Path B - Native install

```sh
git clone https://github.com/AayushBehera/adbibe-video-editor-studio.git
cd adbibe-video-editor
bun install
bun scripts/verify-environment.ts     # checks bun/node/ffmpeg/ffprobe/browser
bun run --cwd packages/studio dev     # http://127.0.0.1:5190
```

Required native tools: Bun 1.4.5, Node.js 22+, FFmpeg + FFprobe, Chrome or
Chromium. See [SYSTEM_DEPENDENCIES.md](./SYSTEM_DEPENDENCIES.md) and the
platform scripts `scripts/setup-windows.ps1` / `scripts/setup-linux.sh`.

## Checks

```sh
bun run --cwd packages/studio-server typecheck
bun run --cwd packages/studio typecheck
bun run --cwd packages/studio-server test
bun run test
```

## A real sample render

1. Put a project with an `index.html` composition under
   `packages/studio/data/projects/<name>/` (the audit fixtures were generated
   with `node scripts/nonai-verify/generate-fixtures.mjs`).
2. With the dev server running:

```sh
curl -X POST http://127.0.0.1:5190/api/projects/<name>/render \
  -H "Content-Type: application/json" \
  -d '{"format":"mp4","fps":30,"quality":"standard","profile":"landscape"}'
```

3. Watch `GET /api/projects/<name>/renders` (or the Render queue in the UI)
   until the job is `complete`; the MP4 appears in
   `packages/studio/data/projects/<name>/renders/`.

## Environment

`.env.example` documents the variables by group (web deployment, storage,
rendering, agent runtime, AI providers, MCP). Secrets stay in `.env` or the
process environment - never in the repository.

## AI features

Without a provider key, AI features report `NOT_CONFIGURED`. Editing, Story
Mode, Media Mode and rendering work without AI credentials.

## Fixture note

Git-LFS-managed test media from the upstream tree is not included in this repository snapshot (pointer-only files were removed). Producer regression tests that need those fixtures are expected to skip or fail until the media is supplied.
