# Adbibe deployment and health verification

The desktop (Tauri) application is unchanged. The same Studio UI and API can be
served over HTTP by the CLI's embedded server, which is what the Docker image
runs.

## Run

```sh
docker compose up --build -d
```

The app is served at `http://localhost:4173`. Compose binds the port to
`127.0.0.1` only for a same-host TLS reverse proxy. Projects, uploads, history,
provider settings, agent caches, speech models and render-frame caches persist
together in the named `adbibe-data` volume mounted at `/data`.

Copy `.env.example` to `.env`, generate a unique password with
`openssl rand -base64 32`, and set both `ADBIBE_DOMAIN` and the exact public
hostname in `HYPERFRAMES_TRUSTED_HOSTS` before running Compose. For a public
VPS, point the domain's DNS A/AAAA record at the server, allow inbound TCP 80
and 443 (and UDP 443 for HTTP/3), then run:

```sh
docker compose --profile public up --build -d
```

The optional `public` profile starts Caddy, obtains and renews TLS certificates
automatically, and proxies HTTPS to the editor over the private Compose network.
The editor's 4173 port remains bound to loopback and is not directly published
to the internet. For local-only use, omit `--profile public` and open
`http://localhost:4173`. The web container refuses
to start unless Basic Authentication is enabled and a strong password is
configured. At startup it fixes ownership of a newly mounted data disk and
then drops privileges to the non-root `bun` user. The image uses its installed
`/usr/bin/chromium` directly rather than relying on a first-use browser download. Basic Authentication is not encrypted without TLS, so keep the
container behind an HTTPS reverse proxy. Only the container liveness route is
unauthenticated. This is single-user access protection, not multi-user account
or project isolation.

**Security boundary:** the Studio API provides project-file, editing, upload
and render capabilities. Docker enables one shared Basic Authentication login
as a protective access gate, but this does not provide multi-user identity,
project isolation, roles or per-user quotas. Do not sell or expose it as a
multi-tenant SaaS service without implementing those controls and completing
an independent security review.

Configuration is read from the process environment (`docker compose` reads
`.env` from the repository root). Never commit real keys or web passwords.
The agent gateway generates its own short-lived per-process bearer token; it
does not need to be configured by the operator.

## Health endpoints

All endpoints are served under `/api` by the shared Studio API, so the web
server and the desktop server expose exactly the same checks.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Full cached report with every check, timestamp, duration and error |
| `GET /api/health/live` | Process liveness: pid, uptime and measured event-loop delay |
| `GET /api/health/ready` | 503 while a required check is `FAIL` or `BLOCKED` |
| `GET /api/health/dependencies` | FFmpeg, FFprobe and Chrome checks |
| `GET /api/health/ai` | AI provider configuration (names only, never key values) |
| `POST /api/health/recheck` | Runs all checks again on demand; used by the dashboard button |

Statuses: `PASS`, `FAIL`, `DEGRADED`, `BLOCKED`, `NOT_CONFIGURED`, `NOT_TESTED`.
No endpoint returns a canned success: a check reports `PASS` only after it
observes the dependency, and `ok: true` in the agent runtime's `/v1/health` is
returned only after the provider catalog resolves.

Startup diagnostics run automatically when the API is created; periodic checks
run every 60 seconds without blocking requests. The dashboard is **Settings →
System Health** and reads only these endpoints.

## Verification

```sh
curl -fsS http://localhost:4173/api/health | jq '{status, generatedAt, uptimeMs}'
curl -fsS http://localhost:4173/api/health/dependencies | jq '.checks[] | {id,status,message}'
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4173/api/health/ready
```

A missing Chrome binary produces `BLOCKED` (Chrome capture disabled) rather than
a failed startup. A missing AI key produces `NOT_CONFIGURED`. Missing FFmpeg or
an unwritable data root produces `FAIL` and `/api/health/ready` returns 503.

## Known prerequisites

- Video rendering needs FFmpeg/FFprobe and Chrome/Chromium; the image installs
  both. Without them the API stays up and reports the real state. The health
  checks read the same overrides the engine uses (`HYPERFRAMES_FFMPEG_PATH`,
  `HYPERFRAMES_FFPROBE_PATH`, `HYPERFRAMES_BROWSER_PATH`) so the dashboard cannot
  disagree with an actual render.
- AI editing needs at least one provider key. Google AI Studio can issue a
  Gemini key, but AI Studio cannot host the Tauri application or run the FFmpeg
  rendering pipeline; it is used only as a credential source.
- The full multi-source editing acceptance test requires real credentials plus
  three source MP4s mounted into the project directory.

## Environment variables (non-secret configuration)

| Variable | Purpose |
| --- | --- |
| `ADBIBE_HOME` | Writable data root; Docker persists this at `/data`. |
| `HOME` | User home for speech models and runtime caches; Docker persists this at `/data/home`. |
| `PROJECT_DIR` | Project directory served by the container; Docker uses `/data/projects`. |
| `PORT` | Embedded CLI server port; defaults to `4173` in Docker, `3002` locally. |
| `HYPERFRAMES_PREVIEW_HOST` | Server bind address; Docker binds `0.0.0.0` inside the container network. |
| `HYPERFRAMES_BROWSER_PATH` | Browser binary used by the render engine; Docker points to its installed `/usr/bin/chromium`. |
| `HYPERFRAMES_TRUSTED_HOSTS` | Exact comma-separated public hostnames/IPs allowed by the DNS-rebinding guard. No scheme, port, wildcard or path. |
| `ADBIBE_WEB_AUTH_REQUIRED` | Docker sets this to `1`; local desktop/preview remains unchanged. |
| `ADBIBE_WEB_USERNAME` / `ADBIBE_WEB_PASSWORD` | Required Docker web login. Password must be at least 16 characters. |
| `HYPERFRAMES_EXTRACT_CACHE_DIR` | Persistent extracted-frame cache; Docker uses `/data/cache/frames`. |
| `HYPERFRAMES_FFMPEG_PATH` / `HYPERFRAMES_FFPROBE_PATH` | Absolute FFmpeg/FFprobe paths. The engine also finds `%USERPROFILE%\\.adbibe\\ffmpeg` on Windows and reuses an existing `.openvids\\ffmpeg` install if needed. |
| `HYPERFRAMES_BROWSER_PATH` or `CHROME_PATH` | Chrome/Chromium binary used for capture and rendering. |
| `ADBIBE_AGENT_SETTINGS_DIR` (legacy alias: `OPENVIDS_AGENT_SETTINGS_DIR`) | Agent-runtime settings directory; Docker sets this to persistent `/data/agent`; otherwise defaults to `~/.adbibe/agent` (existing `~/.openvids/agent` data is reused when present). |
| `GEMINI_API_KEY` (optional) | Google AI Studio key used for vision features such as asset descriptions. Not required to start the app. |

Never store provider keys or web passwords in source files, `.env.example` or container images. Add
production provider credentials in **Settings → Models & Providers** after deployment;
they are saved in the agent settings directory's private
`provider-credentials.json` file. The Studio health report checks only provider
identifiers from that file (and recognized environment-variable names), never key
values. This confirms credential presence, not successful authentication or model
availability; the agent runtime's provider catalog is the authority for those
checks. Gemini (or another supported provider) must be configured there before
fresh AI editing turns can run. Without one, `/api/health/ai` correctly reports
`NOT_CONFIGURED` and the rest of the editor remains usable.

WebMCP is already included in the Studio bundle: native browser WebMCP is used
when available; otherwise the `@mcp-b/global` polyfill exposes
`document.modelContext` and an in-page MCP server for a compatible browser
bridge extension. It is a browser integration, not a separate Docker daemon.
The coding agent's own authenticated runtime is **not** a provider for Adbibe. Its
credentials are never read or reused, and a temporary model bridge used for local
testing has been removed. Do not expect AI turns to work from a local coding-agent
login; configure a permanent provider key instead.

## Local Windows verification without Docker

```sh
node packages/cli/bin/hyperframes.mjs init my-project --example blank --non-interactive
node packages/cli/bin/hyperframes.mjs preview my-project --port=4173 --no-open --foreground
```

Rendering needs FFmpeg, FFprobe and Chrome; the app's onboarding download button
installs a verified FFmpeg build into `%USERPROFILE%\\.adbibe\\ffmpeg` (an existing `.openvids\\ffmpeg` install is reused when present), or set the
three overrides above. Health is served at `http://localhost:4173/api/health*`.

The CLI `dist` bundle must be rebuilt after changing Studio API source:
`bun run build`. On Windows, `bun install --frozen-lockfile` keeps the pinned
toolchain versions; a plain `bun install` can upgrade transitive types and cause
unrelated test-only TypeScript errors.
