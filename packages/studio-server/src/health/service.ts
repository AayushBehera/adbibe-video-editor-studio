import { homedir } from "node:os";
import { join } from "node:path";
import { BUILT_IN_CHECKS, defaultRun } from "./checks.js";
import type {
  HealthCheck,
  HealthCheckContext,
  HealthCheckResult,
  HealthReport,
  HealthStatus,
} from "./types.js";

export interface HealthServiceOptions {
  checks?: HealthCheck[];
  context?: Partial<HealthCheckContext>;
  periodicIntervalMs?: number;
  startedAtMs?: number;
  now?: () => number;
}

export interface HealthService {
  /** Runs startup diagnostics once and starts periodic monitoring. Safe to call more than once. */
  start(): Promise<HealthReport>;
  /** Runs every check now and replaces the cached report. */
  runChecks(): Promise<HealthReport>;
  /** Returns the last completed report without running anything. */
  report(): HealthReport;
  /** Stops periodic monitoring. */
  shutdown(): void;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function overallStatus(checks: HealthCheckResult[]): HealthStatus {
  if (checks.length === 0) return "NOT_TESTED";
  if (checks.some((check) => check.status === "FAIL")) return "FAIL";
  if (checks.some((check) => check.status === "DEGRADED" || check.status === "BLOCKED")) {
    return "DEGRADED";
  }
  return "PASS";
}

export function createHealthService(options: HealthServiceOptions = {}): HealthService {
  const env = options.context?.env ?? process.env;
  const context: HealthCheckContext = {
    ...options.context,
    homeDir:
      options.context?.homeDir ??
      (() => env.ADBIBE_HOME?.trim() || join(homedir(), ".adbibe")),
    env,
    platform: options.context?.platform ?? process.platform,
    now: options.context?.now ?? options.now ?? Date.now,
    run: options.context?.run ?? defaultRun,
  };
  const clock = context.now;
  const startedAtMs = options.startedAtMs ?? clock();
  const checks = options.checks ?? BUILT_IN_CHECKS;
  const periodicIntervalMs = options.periodicIntervalMs ?? 60_000;

  let latest: HealthReport = {
    status: "NOT_TESTED",
    generatedAt: new Date(clock()).toISOString(),
    uptimeMs: Math.max(0, clock() - startedAtMs),
    checks: [],
  };
  let startPromise: Promise<HealthReport> | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;

  const runChecks = async (): Promise<HealthReport> => {
    const results = checks.map((check) => {
      const started = performance.now();
      let outcome;
      try {
        outcome = check.run(context);
      } catch (error) {
        outcome = {
          status: "FAIL" as const,
          message: `${check.label} check threw`,
          error: errorMessage(error),
        };
      }
      return {
        id: check.id,
        label: check.label,
        group: check.group,
        status: outcome.status,
        message: outcome.message,
        ...(outcome.error ? { error: outcome.error } : {}),
        ...(outcome.details ? { details: outcome.details } : {}),
        durationMs: Math.max(0, Math.round(performance.now() - started)),
        checkedAt: new Date(clock()).toISOString(),
      };
    });
    latest = {
      status: overallStatus(results),
      generatedAt: new Date(clock()).toISOString(),
      uptimeMs: Math.max(0, clock() - startedAtMs),
      checks: results,
    };
    return latest;
  };

  return {
    start(): Promise<HealthReport> {
      if (!startPromise) startPromise = runChecks();
      if (periodicIntervalMs > 0 && !timer) {
        timer = setInterval(() => void runChecks(), periodicIntervalMs);
        timer.unref?.();
      }
      return startPromise;
    },
    runChecks,
    report: () => latest,
    shutdown(): void {
      if (timer) clearInterval(timer);
      timer = undefined;
    },
  };
}
