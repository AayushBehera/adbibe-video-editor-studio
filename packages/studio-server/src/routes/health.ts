import { Hono } from "hono";
import {
  createHealthService,
  type HealthService,
  type HealthServiceOptions,
} from "../health/service.js";
import type { HealthGroup, HealthReport } from "../health/types.js";

export type { HealthService };

export interface HealthRoutesOptions extends HealthServiceOptions {
  service?: HealthService;
  start?: boolean;
}

function filtered(report: HealthReport, groups: readonly HealthGroup[]): HealthReport {
  return { ...report, checks: report.checks.filter((check) => groups.includes(check.group)) };
}

/**
 * Registers real health endpoints on the shared studio API (mounted under /api
 * by both the Vite dev server and the CLI embedded server).
 */
export function registerHealthRoutes(api: Hono, options: HealthRoutesOptions = {}): HealthService {
  const { service: injected, start = true, ...serviceOptions } = options;
  const service = injected ?? createHealthService(serviceOptions);
  if (start) void service.start();

  api.get("/health", (context) => context.json(service.report()));

  api.get("/health/live", async (context) => {
    const scheduled = performance.now();
    await new Promise<void>((resolve) => setImmediate(resolve));
    const eventLoopDelayMs = Math.max(0, Math.round((performance.now() - scheduled) * 100) / 100);
    const report = service.report();
    return context.json({
      status: "PASS",
      pid: process.pid,
      uptimeMs: report.uptimeMs,
      eventLoopDelayMs,
      checkedAt: new Date().toISOString(),
    });
  });

  api.get("/health/ready", (context) => {
    const report = service.report();
    const blocking = report.checks.filter(
      (check) => check.status === "FAIL" || check.status === "BLOCKED",
    );
    const status =
      report.status === "NOT_TESTED" ? "NOT_TESTED" : blocking.length > 0 ? "FAIL" : "PASS";
    return context.json({ ...report, status }, status === "FAIL" ? 503 : 200);
  });

  api.get("/health/dependencies", (context) =>
    context.json(filtered(service.report(), ["dependency"])),
  );

  api.get("/health/ai", (context) => context.json(filtered(service.report(), ["ai"])));

  api.post("/health/recheck", async (context) => context.json(await service.runChecks()));

  return service;
}
