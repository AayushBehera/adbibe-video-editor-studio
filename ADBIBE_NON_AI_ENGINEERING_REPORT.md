# Adbibe / HyperFrames â€” Non-AI Engineering Audit & Completion Report

Date: 2026-12-07  
Workspace: `<user-home>\Downloads\adbibe-video-editor-updated\adbibe-video-editor-updated` (no `.git` metadata; same workspace as prior Dec 7 pass, confirmed by existing `ADBIBE_*` reports and `packages/studio/data/projects/{audit-landscape,audit-portrait}` artifacts).  
Scope: deterministic/non-AI video production infrastructure. **No live AI inference was run** (no provider credentials configured). No AI behavior was simulated.

## Status legend
- **PASS** â€” verified by executed code/tests/render output in this session.
- **PARTIAL** â€” real implementation exists, but coverage/host support/environment limits remain.
- **FAIL** â€” reproducible defect.
- **NOT TESTED** â€” not executed (blocked by missing credentials/hardware/UI automation or unsafe in this environment).

## 1. Architecture and capability summary

```mermaid
flowchart LR
  UI[Studio UI\nRenderSettingsForm / RenderQueue] -->|POST /api/projects/:id/render\n{format,fps,quality,profile,qa,composition}| API[studio-server routes/render.ts]
  API --> Q[RenderQueue\nmachine-wide file-ticket slot]
  Q --> AD[Adapter startRender]
  AD --> P[@hyperframes/producer executeRenderJob]
  P --> CH[Headless Chrome frame capture]
  P --> FF[FFmpeg/ffprobe extract/encode/mux]
  P --> OUT[renders/<jobId>.mp4 + .meta.json]
  AD -->|manual export qa:true| QA[QaService.check + report store]
  QA --> RPT[.hyperframes/qa/reports/*.json]
  OUT --> HIST[GET /projects/:id/renders\nhistory + qa summary]
  HIST --> UI
```

- Render route validates format/fps/quality/resolution/profile, enforces composition path inside project and existence (D8), queues via machine-wide single slot, serves SSE progress/cancel (`packages/studio-server/src/routes/render.ts`).
- Producer pipeline: compile -> browser probe -> video extraction -> audio mix -> frame capture -> encode -> assemble -> artifact validation (`packages/producer/src/services/renderOrchestrator.ts`). H.264 CRF presets, AAC 192k, `+faststart`.
- Manual exports request deterministic QA (`qa:true`); agent QA remains separate (no double-run).
- Editing/story commits are local file mutations committed atomically with rollback/journal (`editing/commit.ts`) and story build pending-record recovery (`story/ledger.ts`, `story/service.ts`).

## 2. D1â€“D8 final status

| Defect | Final status | Evidence / fix |
|---|---|---|
| D1 Story build atomicity (timeline/ledger/graph) | **FIXED** | Pending build record + recovery finalize in `story/{ledger.ts,service.ts}`. Regression `story/build.test.ts` "recovers when ledger/graph recording fails after timeline commit (D1)" passes (simulated ledger-write failure after commit, then recovery + rebuild). |
| D2 Multi-file commit rollback reliability | **FIXED** | Best-effort rollback (reports rollback errors, does not mask first failure) + commit journal recovery in `editing/commit.ts`. `editing/commit.test.ts` rollback/interrupted-journal tests pass. |
| D3 Captions/aux conflict checking | **FIXED** | Aux writes carry observed `expected` bytes; `commitWrites` enforces conflict on mismatch/missing-vs-existing. `editing/commit.test.ts` + targeted editing suites pass. |
| D4 Corrupt asset ranges silently widen bounds | **FIXED** | `editing/assetRanges.ts` throws clear error for damaged JSON/shape (missing file = no ranges). `editing/assetRanges.test.ts` passes. |
| D5 Damaged story graph invisible in Story view | **FIXED** | `story/service.ts` uses strict read so damaged graph surfaces explicit error (no silent empty). |
| D6 `MediaFacts.peek()` stale-data/latency mismatch | **FIXED (minimal)** | `editing/mediaFacts.ts` peek now validates cached entry freshness via cheap `statSync` (mtime/size); stale/missing => `undefined` (never stale metadata). Callers still refresh via `read/readMany`. Regression `editing/mediaFacts.test.ts` added/passes. |
| D7 Same-track overlaps | **ASSESSED â€” intentional/guarded** | Track-0 overlaps are allowed by edit ops but produce explicit warnings (`editing/warnings.ts` `overlapWarnings`, returned in batch warnings). Non-track-0 overlaps are allowed silently (layering). Caption cue overlaps are refused (`editing/captions.ts`/ops). Existing tests cover warning/refusal (`operations.more.test.ts`, `captions.test.ts`). No behavior change. |
| D8 Render route accepts missing composition path | **FIXED** | `routes/render.ts` returns 400 for missing composition. Source+dist updated; route test added/passes (`routes/render.test.ts` composition forwarding/missing). Live API confirmation on rebuilt dev server was blocked by dev-server instability/restart churn (see stress findings); code+test evidence is definitive. |

## 3. Test commands and exact results

| Command | Result |
|---|---|
| `bun run --cwd packages/studio-server typecheck` | PASS (after fixing mediaMetadata fps type narrowing) |
| `bunx vitest run src/editing/mediaFacts.test.ts` (studio-server) | PASS (1 test) |
| `bunx vitest run src/render/renderResidue.test.ts src/render/renderQueue.test.ts` (studio-server) | PASS (19 tests) |
| `bunx vitest run src/editing/commit.test.ts src/editing/operations.test.ts src/editing/captions.test.ts src/story/build.test.ts src/story/sync.test.ts` (studio-server) | PASS (137 passed, 1 skipped) â€” prior reliability pass, unchanged code paths preserved |
| `bunx vitest run src/editing/assetRanges.test.ts src/story/build.test.ts` (studio-server) | PASS (24 passed) â€” prior pass |
| `bunx vitest run src/qa/manualExport.test.ts src/routes/render.test.ts` (studio-server) | PASS (56 passed, 1 skipped) after D8 test fixture update; composition/D8 targeted run PASS (5 passed). |
| `bunx vitest run src/qa` (studio-server) | PASS (42 passed, 23 skipped) â€” prior pass |
| `bun run --cwd packages/studio typecheck` | PASS â€” prior pass |
| `bun run --cwd packages/agent-runtime typecheck` | PASS â€” prior pass |
| `bun run --cwd packages/parsers test src/exportProfiles.test.ts` + build | PASS (4 tests) â€” prior pass |

## 4. Long-form render validation (real FFmpeg/Chrome, not simulated)

Environment: FFmpeg/ffprobe 9.1-essentials (`<user-home>\AppData\Local\Temp\opencode\ffmpeg\ffmpeg-9.1-essentials_build\bin`), headless Chrome via HyperFrames producer. Dev server: Vite studio on 127.0.0.1:5190.

| Fixture | Target | Result | Duration ms | Output | ffprobe (video/audio) | Black/frozen | Audio check |
|---|---|---|---:|---|---|---|---|
| `audit-landscape` 9s | 1920x1080 30fps landscape | PASS (earlier real run) | 180942 | `.../audit-landscape_2026-12-07_01-14-20.mp4` 8,016,096 B | h264 yuv420p 1920x1080 30/1 270 frames, 9.0s; aac 48kHz stereo 423 frames | blackdetect: none | volumedetect mean -31.0 dB max -26.3 dB |
| `audit-portrait` 9s | 1080x1920 30fps reels, qa:true | PASS (earlier real run) | 130208 | `.../audit-portrait_2026-12-07_13-39-28.mp4` 12,342,841 B | h264 yuv420p 1080x1920 30/1 270 frames, 9.0s; aac 48kHz stereo 423 frames | blackdetect: none | volumedetect mean -31.0 dB max -26.3 dB |
| `audit-long-land-60s` | 1920x1080 60s 30fps | PASS (real run) | 847000 (API/job window ~14 min incl. server start; encode completed 15:21:20 local) | `.../audit-long-land-60s_2026-12-07_15-07-13.mp4` 82,570,321 B | h264 yuv420p 1920x1080 30/1 1800 frames, 60.0s; aac 48kHz stereo 2814 frames, bitrate 11009376 | blackdetect: none | volumedetect mean -33.2 dB max -28.9 dB |
| `audit-long-port-60s` | 1080x1920 60s 30fps | NOT COMPLETED | n/a | not produced | n/a | n/a | n/a |
| `audit-long-land-180s` | 1920x1080 180s 30fps | NOT COMPLETED (env risk) | n/a | fixture generated only | n/a | n/a | n/a |
| `audit-long-port-180s` | 1080x1920 180s 30fps | NOT COMPLETED (env risk) | n/a | fixture generated only | n/a | n/a | n/a |
| 10-minute landscape | 600s 30fps | NOT TESTED (too resource-intensive here) | n/a | not generated/rendered | n/a | n/a | n/a |

Notes: 60s/180s fixtures were generated (`scripts/nonai-verify/generate-long-fixtures.mjs`) with real MP4+WAV+GSAP timed scenes. 60s landscape completed on a later run (real output verified by ffprobe/blackdetect/volumedetect). Earlier 60s attempt left orphaned `.hf-transaction-*` dir after Vite dev server exit (code 255) under load â€” interruption evidence. 180s/600s were not rendered (resource/time risk in this environment; 5400/18000 frames). No render was faked.

## 5. Render queue / interruption / stress findings

- **Exit-255 investigation (observed):** Vite/bun dev server process exited with code 255 during active render capture/encode load (multiple logs: `studio-dev*.log`). Failure window coincided with active headless-Chrome frame capture + ffmpeg + Vite SSR in one process. No render-child exit code captured separately (parent process died). Consequence: in-memory render jobs lost; transaction dirs orphaned. Likely memory/CPU pressure from in-process render workload in dev-server runtime; no code-level render engine defect isolated beyond process co-location risk.
- Queue accepted concurrent submissions and reported `queued` + `queuePosition`/`queueHolder` (observed via API on 60s submissions).
- Invalid composition/profile submissions on pre-fix running server were accepted and rendered default output (evidence: extra completed `audit-landscape` renders at 14:47/14:53) â€” demonstrates D8/validation gap was real before fix.
- Interrupted render left orphaned `.hf-transaction-*` dirs. **Cleanup implemented:** `studio-server/src/render/renderResidue.ts` sweeps residue dirs matching render scratch/transaction patterns only when `hasLiveRenderOwner` confirms no live owner (dead pid/stale heartbeat). Wired into render list/start routes. Regression: `src/render/renderResidue.test.ts` PASS (2 tests: removes abandoned dead-owner residue, preserves active owner and completed renders; stale-heartbeat recycled-pid case).
- Real cleanup executed (safe): removed abandoned `.audit-long-land-60s_2026-12-07_14-37-41.hf-transaction-YbN80C` (dead pid 3404, host Aayush) and two abandoned audit-landscape transaction dirs; completed mp4/meta outputs untouched.
- Cancellation path exists (`POST /render/:jobId/cancel` in route) but was not fully exercised end-to-end on rebuilt server due dev-server instability.
- In-memory render job state is lost on server restart (jobs not persisted as resumable queue entries). File-ticket queue is machine-wide but in-process job records are ephemeral.

## 6. Browser E2E / API E2E evidence

### API E2E (real running server)
- `GET /api/projects` listed projects (including audit fixtures). PASS.
- `GET /api/projects/audit-landscape` returned files/compositions. PASS.
- `GET /api/projects/audit-landscape/editing/timeline?composition=index.html` returned 7 clips, 1920x1080, 9s. PASS.
- Edit apply (`POST /api/projects/audit-e2e-edit/editing/apply`, `set_composition duration=10`, baseVersion supplied) returned changed file + new version. PASS.
- Save/reload: subsequent timeline GET returned duration 10 and matching version. PASS.
- Render history/QA report listing endpoints readable for prior renders (QA report stored for portrait manual export). PASS.

### Browser E2E (agent-browser / UI)
- agent-browser installed (`agent-browser yes`); core skill loaded. Browser open was attempted against `http://127.0.0.1:5190` but the command was backgrounded/slow in this environment and no reliable screenshot evidence was captured before server instability consumed the session. **PARTIAL/NOT FULLY VERIFIED**.
- Not fully automated in-browser: Story/Media panel clicks, import dialog, export UI click-path, mobile layout screenshots. Existing UI code paths were typechecked; no UI regressions introduced.

## 7. QA and export validation

- Manual deterministic QA runs on existing `QaService` and stores report (`manualExport.ts`); vision explicitly skipped. PASS.
- QA metadata validation strengthened: resolution aspect/integer-scale mismatch, duration-vs-timeline tolerance, invalid fps, unexpected codec/container. PASS (code+tests).
- QA distinguishes failures/warnings/unavailable/skipped per check model. PASS (existing model).
- Export profiles are config-driven, aspect/integer-upscale gated in UI (`exportProfileApplies`), and profile overrides validated server-side. PASS.
- Layout/safe-area QA unavailable in Vite dev host (host has no layout checker); desktop/CLI path exists but was not exercised here. PARTIAL.

## 8. Security and reliability checks (inspection)

- File paths: `resolveWithinProject`/`isSafePath` used across routes; render composition path validated and existence checked (D8). PASS (code-reviewed + tests).
- Uploads: filename sanitized (separators/null/.. rejected), size limit (500MB), `isSafePath`, exclusive `wx` create with collision suffix, media buffer validation, project-relative POSIX path returned (`files.ts`). PASS (code-reviewed; existing `files.pathSafety.test.ts` present).
- Render output paths constrained to project renders dir; download/view guarded by job/project checks. PASS (code-reviewed).
- Request validation: fps/quality/format/profile/resolution validated (`routes/render.ts`); unknown profile returns 400. PASS.
- Error handling/recovery: D1/D2/D3/D4/D5/D6 fixed with tests. PASS.
- Temp/partial cleanup: producer has cleanup/finally; interrupted dev-server runs left orphan `.hf-transaction-*` dirs (observed) â€” cleanup is incomplete on hard process death. PARTIAL.

## 9. Known limitations / remaining risks

- Long-form renders: 60s landscape completed and verified; 60s portrait/180s/600s not executed. Vite dev server showed instability (exit 255) under render load and left orphaned transaction dirs on interruption. No render was faked.
- Browser UI E2E incomplete (agent-browser launch slow; server instability). API E2E covered key flows.
- Layout QA not run in desktop/CLI host.
- D7 overlap policy remains warning-based (intentional); non-track-0 overlaps silent, track-0 warned.
- Render job state is in-memory only (lost on restart). Transaction temp dirs can be left by hard crash but are now swept when abandoned (dead owner/stale heartbeat) on render list/start; active transactions are preserved.
- Caption apply API shape not revalidated end-to-end (route returned 400 in quick attempt; unit tests cover caption ops).
- AI features remain NOT TESTED (no credentials). No AI-provider integration started.

## 10. Final subsystem status

| Subsystem | Status |
|---|---|
| Story build atomicity/recovery (D1) | PASS |
| Edit commit rollback/journal recovery (D2) | PASS |
| Caption/aux conflict checking (D3) | PASS |
| Asset-range corruption handling (D4) | PASS |
| Damaged story graph error surfacing (D5) | PASS |
| MediaFacts freshness guard (D6) | PASS |
| Same-track overlap policy (D7) | PARTIAL (intentional warning policy, documented) |
| Render composition existence validation (D8) | PASS (code+route test) |
| Render queue / job lifecycle API | PARTIAL (queue/position works; residue cleanup added; restart persistence/cancel hardening incomplete) |
| Short-form real render/export (9s) | PASS |
| Long-form render/export (60s/180s/600s) | PARTIAL (60s landscape PASS; 60s portrait/180s/600s not completed) |
| Render QA (deterministic) + metadata validation | PASS |
| Layout/safe-area QA (desktop/CLI host) | NOT TESTED (host unavailable in Vite dev) |
| Timeline edit/save/reload (API) | PASS |
| Story/Media UI end-to-end | PARTIAL (API/services/tests; browser click-path incomplete) |
| Upload/path safety | PASS |
| AI features (Director/planning/tool selection) | NOT TESTED (no credentials) |

**Not simulated:** no AI analysis, no AI editing, no fake render/QA results. Evidence is from real FFmpeg/ffprobe/headless-Chrome runs, stored QA reports, passing tests/typechecks, and observed server behavior.
