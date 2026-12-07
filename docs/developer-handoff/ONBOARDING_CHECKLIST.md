# Onboarding checklist

- [ ] Clone the repository (do not copy a working tree without `.git`).
- [ ] Confirm the workspace layout (`packages/*`, `apps/desktop`, `bun.lock`).
- [ ] Install Bun 1.4.5 and Node.js 22+ (native path) or Docker Desktop (Docker path).
- [ ] Install FFmpeg + FFprobe and Chrome/Chromium (or use the Docker image).
- [ ] `cp .env.example .env`; leave AI keys empty unless needed.
- [ ] `bun install` (native) or `docker compose build` (Docker).
- [ ] `bun scripts/verify-environment.ts` - all required checks PASS.
- [ ] `bun run --cwd packages/studio-server typecheck` - no errors.
- [ ] `bun run --cwd packages/studio typecheck` - no errors.
- [ ] Targeted tests: `bunx vitest run src/editing/commit.test.ts src/editing/mediaFacts.test.ts src/render/renderResidue.test.ts` in `packages/studio-server`.
- [ ] Start the app: `bun run --cwd packages/studio dev` or `docker compose up`; open <http://127.0.0.1:5190>.
- [ ] Run a real render and verify the MP4 with `ffprobe` (resolution, fps, codec, duration, audio).
- [ ] Keep secrets out of git: only `.env.example` is committed.
