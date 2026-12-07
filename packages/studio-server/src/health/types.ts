/** Statuses are deliberately explicit: no endpoint may report a success it did not observe. */
export type HealthStatus =
  | "PASS"
  | "FAIL"
  | "DEGRADED"
  | "BLOCKED"
  | "NOT_CONFIGURED"
  | "NOT_TESTED";

export type HealthGroup = "storage" | "dependency" | "ai" | "runtime" | "database";

export interface HealthCheckResult {
  id: string;
  label: string;
  group: HealthGroup;
  status: HealthStatus;
  durationMs: number;
  checkedAt: string;
  message: string;
  error?: string;
  details?: Record<string, unknown>;
}

export interface HealthReport {
  status: HealthStatus;
  generatedAt: string;
  uptimeMs: number;
  checks: HealthCheckResult[];
}

export interface HealthCommandResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
}

/** Injected into every check so checks stay synchronous, testable, and side-effect-light. */
export type AgentRuntimeLifecycle = "stopped" | "starting" | "running" | "failed";

export interface HealthCheckContext {
  /** The application data root (not the process-wide env snapshot). */
  homeDir: () => string;
  /** Current lazy gateway lifecycle state; null means this host has no agent gateway. */
  agentRuntimeStatus?: () => AgentRuntimeLifecycle | null;
  env: NodeJS.ProcessEnv;
  platform: NodeJS.Platform;
  now: () => number;
  run: (command: string, args: readonly string[]) => HealthCommandResult;
}

export interface HealthCheckOutcome {
  status: HealthStatus;
  message: string;
  error?: string;
  details?: Record<string, unknown>;
}

export interface HealthCheck {
  id: string;
  label: string;
  group: HealthGroup;
  run(context: HealthCheckContext): HealthCheckOutcome;
}
