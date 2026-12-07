import type { QaCheckResponse, QaIssue, QaReport, QaReportInput } from "@hyperframes/agent-protocol";
import { basename } from "node:path";
import { probeMediaMetadata } from "../helpers/mediaMetadata.js";
import type { ResolvedProject } from "../types.js";
import type { QaService } from "./service.js";

/**
 * Deterministic QA for a render the user exported from the Renders panel.
 *
 * Until now the QA service (`check` + persisted reports under
 * `.hyperframes/qa/`) only ran inside agent turns, so a manual export got the
 * producer's artifact validation but no black/frozen/silence/layout/timeline
 * findings. This runs the same service, with the balanced preset's sampling
 * budget, and stores the result as a report whose session is the export
 * (`manual-<jobId>`, no turn/chat) — the reports list and the render panel
 * read it exactly like an agent pass's report. Vision review is skipped and
 * says so: this path has no model call.
 */
export interface ManualExportQaJob {
  jobId: string;
  outputPath: string;
  composition?: string;
  quality: string;
}

const VISION_SKIPPED_REASON = "Manual export: deterministic checks only, no AI visual review";

type QaRunner = Pick<QaService, "check" | "saveReport">;

export async function runManualExportQa(
  qa: QaRunner,
  project: ResolvedProject,
  job: ManualExportQaJob,
  signal?: AbortSignal,
): Promise<QaReport> {
  const render = `renders/${basename(job.outputPath)}`;
  const checked: QaCheckResponse = await qa.check(
    project,
    {
      render,
      ...(job.composition ? { composition: job.composition } : {}),
      framesPerMinute: 12,
      maxFrames: 24,
    },
    signal,
  );
  const meta = await probeMediaMetadata(job.outputPath).catch(() => null);
  const issues: QaIssue[] = checked.issues.map((draft, index) => ({
    ...draft,
    id: `p1-${index + 1}`,
    status: "new",
    firstSeenPass: 1,
  }));
  const input: QaReportInput = {
    sessionId: `manual-${job.jobId}`,
    turnId: null,
    chatId: null,
    pass: 1,
    passLimit: 1,
    preset: "balanced",
    composition: checked.composition,
    fingerprint: checked.fingerprint,
    timelineVersion: checked.timelineVersion,
    render: {
      path: render,
      duration: meta?.durationSeconds ?? checked.duration,
      width: meta?.width ?? 0,
      height: meta?.height ?? 0,
      hasAudio: meta?.hasAudio ?? null,
      quality: job.quality,
      origin: "turn",
    },
    renderError: null,
    checks: [
      ...checked.checks,
      { id: "vision", status: "skipped", detail: VISION_SKIPPED_REASON },
    ],
    vision: {
      status: "skipped",
      reason: VISION_SKIPPED_REASON,
      model: null,
      frames: 0,
      rounds: 0,
    },
    issues,
    resolved: [],
    previousReportId: null,
    scope: "deterministic",
  };
  return qa.saveReport(project, input);
}
