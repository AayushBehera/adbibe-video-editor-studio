import { describe, expect, it, vi } from "vitest";
import type { QaCheckResponse, QaReportInput } from "@hyperframes/agent-protocol";
import { runManualExportQa } from "./manualExport.js";
import type { ResolvedProject } from "../types.js";

const project = { id: "demo", dir: "/project" } as ResolvedProject;

function fakeQa(checkedIssues: QaCheckResponse["issues"]) {
  const saved: QaReportInput[] = [];
  const check = vi.fn(async (): Promise<QaCheckResponse> => ({
    fingerprint: "fp-1",
    composition: "index.html",
    timelineVersion: "v3",
    duration: 9,
    checks: [{ id: "render", status: "ran", detail: "1920×1080, 9.00 s, audio" }],
    issues: checkedIssues,
    samples: [],
  }));
  const saveReport = vi.fn((_project: ResolvedProject, input: QaReportInput) => {
    saved.push(input);
    return { ...input, id: "qa-x", schemaVersion: 1 as const, createdAt: 1, counts: {
      issues: input.issues.length, errors: 0, warnings: 0, fixable: 0,
      new: input.issues.length, persisting: 0, reappeared: 0, fixed: 0,
    }, current: true };
  });
  return { qa: { check, saveReport }, check, saveReport, saved };
}

describe("runManualExportQa", () => {
  it("checks the exported file and stores a turn-less deterministic report", async () => {
    const { qa, check, saved } = fakeQa([]);
    const report = await runManualExportQa(qa, project, {
      jobId: "demo_2026-01-01_00-00-00",
      outputPath: "/project/renders/demo_2026-01-01_00-00-00.mp4",
      quality: "standard",
    });

    expect(check).toHaveBeenCalledWith(
      project,
      expect.objectContaining({ render: "renders/demo_2026-01-01_00-00-00.mp4", framesPerMinute: 12, maxFrames: 24 }),
      undefined,
    );
    expect(saved).toHaveLength(1);
    const input = saved[0];
    expect(input.sessionId).toBe("manual-demo_2026-01-01_00-00-00");
    expect(input.turnId).toBeNull();
    expect(input.chatId).toBeNull();
    expect(input.scope).toBe("deterministic");
    expect(input.vision.status).toBe("skipped");
    expect(input.checks).toContainEqual(expect.objectContaining({ id: "vision", status: "skipped" }));
    expect(input.render?.path).toBe("renders/demo_2026-01-01_00-00-00.mp4");
    expect(input.render?.origin).toBe("turn");
    expect(report.id).toBe("qa-x");
  });

  it("turns check drafts into first-pass issues with stable ids", async () => {
    const { qa, saved } = fakeQa([
      {
        kind: "black_frames", severity: "error", source: "render",
        check: "blackdetect", start: 1, end: 2, clipIds: [], subject: null,
        message: "Black frames from 1.00s to 2.00s", fixable: false, owner: null, suggestion: null,
      },
    ]);
    await runManualExportQa(qa, project, {
      jobId: "j1", outputPath: "/project/renders/j1.mp4", quality: "draft",
    });
    expect(saved[0].issues).toHaveLength(1);
    expect(saved[0].issues[0]).toMatchObject({ id: "p1-1", status: "new", firstSeenPass: 1, severity: "error" });
  });
});
