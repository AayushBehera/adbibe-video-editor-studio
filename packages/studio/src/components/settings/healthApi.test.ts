import { describe, expect, it, vi } from "vitest";
import { fetchHealthReport, parseHealthReport, recheckHealth } from "./healthApi";

const payload = {
  status: "DEGRADED",
  generatedAt: "2026-11-30T00:00:00.000Z",
  uptimeMs: 1200,
  checks: [
    {
      id: "ffmpeg",
      label: "FFmpeg",
      group: "dependency",
      status: "FAIL",
      message: "FFmpeg is unavailable at ffmpeg",
      error: "ENOENT",
      durationMs: 4,
      checkedAt: "2026-11-30T00:00:00.000Z",
    },
  ],
};

describe("healthApi", () => {
  it("parses a real health report without dropping check details", () => {
    expect(parseHealthReport(payload)).toEqual(payload);
  });

  it("rejects a response that is not a health report", () => {
    expect(parseHealthReport({ ok: true })).toBeNull();
  });

  it("reads GET /api/health", async () => {
    const fetchImpl = vi.fn(async () => Response.json(payload));
    const report = await fetchHealthReport(fetchImpl);

    expect(fetchImpl).toHaveBeenCalledWith("/api/health", expect.any(Object));
    expect(report?.status).toBe("DEGRADED");
  });

  it("runs an on-demand recheck through POST /api/health/recheck", async () => {
    const fetchImpl = vi.fn(async () => Response.json({ ...payload, status: "PASS" }));
    const controller = new AbortController();
    const report = await recheckHealth(fetchImpl, controller.signal);

    expect(fetchImpl).toHaveBeenCalledWith(
      "/api/health/recheck",
      expect.objectContaining({ method: "POST", signal: controller.signal }),
    );
    expect(report?.status).toBe("PASS");
  });
});
