# Docker development environment

Verified on Windows 11 + Docker Desktop 29.5.3 / Compose v5.1.4 (2026-12-07).
The same files target Linux Docker Engine; the Linux Docker path was not run
end-to-end on a Linux host in this session.

## What you get

| Service | Image | Port | Purpose |
|---|---|---|---|
| `studio` | `adbibe-video-editor:dev` (or your published image) | `127.0.0.1:5190` | Vite dev server + Studio API (hot reload) |

The image contains Bun 1.4.5, FFmpeg/FFprobe, Chromium and the workspace
dependencies. Source is bind-mounted at `/app`; `node_modules` of the root and
of every workspace package live in named volumes built inside Linux, so host
(Windows/macOS) binaries never enter the container.

System tools verified inside the container:
`bun 1.4.5`, `ffmpeg 7.1.6` (Debian 13), `ffprobe 7.1.6`, `Chromium 156.0.8078.129`.
`node` is **not** installed in the container: the app and tests run under Bun.
Scripts that call `node` explicitly need Node.js 22+ on the host, or run them
as `bun <script>` inside the container.

## Prerequisites

- Docker Desktop (Windows/macOS) or Docker Engine + Compose (Linux).
- Git.
- Optional for the Tauri desktop build: Rust 1.77.2+ and platform toolchain.

## Start

```sh
git clone https://github.com/AayushBehera/adbibe-video-editor-studio.git
cd adbibe-video-editor
cp .env.example .env       # leave keys empty unless you need AI features

docker compose build      # or: docker pull <dockerhub-user>/adbibe-dev:1.0.0
docker compose up
```

Open <http://127.0.0.1:5190>. Logs: `docker compose logs -f studio`.

Stop: `docker compose down`. Data (`packages/studio/data/projects`) lives in the
bind-mounted source tree; the `adbibe-home` volume keeps browser/font/model
caches across rebuilds.

## Using a published image

`compose.yaml` uses the local image by default. To use a registry image:

```sh
export ADBIBE_DEV_IMAGE=<dockerhub-user>/adbibe-dev:1.0.0
docker compose pull
docker compose up
```

Publishing (needs `docker login` first):

```sh
docker tag adbibe-video-editor:dev <dockerhub-user>/adbibe-dev:1.0.0
docker push <dockerhub-user>/adbibe-dev:1.0.0
```

At the time of writing no Docker Hub account was authenticated on this machine,
so no image was pushed.

## Production web runtime

`docker-compose.yml` is unchanged and remains the production/self-hosted web
deployment (Basic Auth, `/data` volume, Caddy profile). Because Compose prefers
`compose.yaml` when both files exist, pass the file explicitly:

```sh
docker compose -f docker-compose.yml up --build -d
```

## Rebuild after dependency changes

```sh
docker compose build --no-cache
docker compose up
```

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `ports are not available: 5190` | A host dev server (or another container) already listens on 5190. Stop it: `docker compose down` or kill the host process. |
| Vite is slow to start | First start installs/optimizes deps; later starts reuse the `adbibe-nm-studio` volume. |
| Chrome capture fails | `HYPERFRAMES_BROWSER_PATH=/usr/bin/chromium` is set by Compose; check `docker compose exec studio chromium --version`. |
| Render killed | Increase Docker Desktop memory (rendering 60 s at 1080p used ~4 workers; 180 s+ needs headroom) and disk for `/tmp`. |
| Wrong node_modules after switching host | `docker compose down -v` deletes the dependency volumes; run `docker compose up --build` to repopulate them. |
| Files owned by root on Linux | The container runs as `bun` (uid 1000). Use a host user with uid 1000 or adjust with `user:` in `compose.yaml`. |

## Known limits (verified)

- 9 s renders (landscape and portrait) complete inside the container; a 60 s
  1080p render also completed (real output, ffprobe-verified).
- Render jobs are held in memory by the Studio server: restarting the container
  loses queued/in-flight job records. Abandoned `.hf-transaction-*` dirs are
  swept on the next render list/start when their owner is dead.
- Docker GPU acceleration was not tested; capture ran on software rendering.
