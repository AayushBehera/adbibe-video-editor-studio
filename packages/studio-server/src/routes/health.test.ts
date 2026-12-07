import { describe, expect, it, vi } from "vitest";
import { Hono } from "hono";
import { registerHealthRoutes, type HealthService } from "./health";
import type { HealthReport } from "../health/types";

const report: HealthReport = {
  status: "DEGRADED",
  generatedAt: "2026-11-30T00:00:00.000Z",
  uptimeMs: 5000,
  checks: [
    {
      id: "storage",
      label: "Storage",
      group: "storage",
      status: "PASS",
      durationMs: 2,
      checkedAt: "2026-11-30T00:00:00.000Z",
      message: "writable",
    },
    {
      id: "ffmpeg",
      label: "FFmpeg",
      group: "dependency",
      status: "FAIL",
      durationMs: 3,
      checkedAt: "2026-11-30T00:00:00.000Z",
      message: "missing",
      error: "ENOENT",
    },
    {
      id: "aiProviders",
      label: "AI providers",
      group: "ai",
      status: "NOT_CONFIGURED",
      durationMs: 1,
      checkedAt: "2026-11-30T00:00:00.000Z",
      message: "no provider key",
    },
  ],
};

function service(overrides: Partial<HealthService> = {}): HealthService {
  return {
    start: vi.fn(async () => report),
    report: vi.fn(() => report),
    runChecks: vi.fn(async () => report),
    shutdown: vi.fn(),
    ...overrides,
  };
}

function appWith(health: HealthService) {
  const app = new Hono();
  registerHealthRoutes(app, { service: health, start: false });
  return app;
}

describe("health routes", () => {
  it("GET /health/live reports observable liveness evidence", async () => {
    const app = appWith(service());

    const res = await app.request("http://localhost/health/live");
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toMatchObject({ status: "PASS", pid: process.pid });
    expect(typeof body.eventLoopDelayMs).toBe("number");
    expect(typeof body.uptimeMs).toBe("number");
    expect(typeof body.checkedAt).toBe("string");
  });

  it("GET /health returns the current cached report", async () => {
    const health = service();
    const app = appWith(health);

    const res = await app.request("http://localhost/health");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(report);
    expect(health.report).toHaveBeenCalled();
  });

  it("GET /health/ready returns 503 while a required dependency is failing", async () => {
    const app = appWith(service());

    const res = await app.request("http://localhost/health/ready");

    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ status: "FAIL" });
  });

  it("GET /health/dependencies returns only dependency checks", async () => {
    const app = appWith(service());

    const body = await (await app.request("http://localhost/health/dependencies")).json();

    expect(body.checks.map((check: { id: string }) => check.id)).toEqual(["ffmpeg"]);
  });

  it("GET /health/ai returns only AI checks", async () => {
    const app = appWith(service());

    const body = await (await app.request("http://localhost/health/ai")).json();

    expect(body.checks.map((check: { id: string }) => check.id)).toEqual(["aiProviders"]);
  });

  it("POST /health/recheck runs a fresh check instead of replaying the cache", async () => {
    const fresh: HealthReport = { ...report, status: "PASS" };
    const health = service({ runChecks: vi.fn(async () => fresh) });
    const app = appWith(health);

    const body = await (await app.request("http://localhost/health/recheck", { method: "POST" })).json();

    expect(body.status).toBe("PASS");
    expect(health.runChecks).toHaveBeenCalled();
  });
});
