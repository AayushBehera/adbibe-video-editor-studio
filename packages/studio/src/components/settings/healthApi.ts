/** Front-end view of the backend health report. Every field comes from /api/health. */
export interface HealthCheckView {
  id: string;
  label: string;
  group: string;
  status: string;
  message: string;
  error?: string;
  durationMs: number;
  checkedAt: string;
}

export interface HealthReportView {
  status: string;
  generatedAt: string;
  uptimeMs: number;
  checks: HealthCheckView[];
}

const STATUSES = new Set(["PASS", "FAIL", "DEGRADED", "BLOCKED", "NOT_CONFIGURED", "NOT_TESTED"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseCheck(value: unknown): HealthCheckView | null {
  if (!isRecord(value)) return null;
  const { id, label, group, status, message, durationMs, checkedAt } = value;
  if (
    typeof id !== "string" ||
    typeof label !== "string" ||
    typeof group !== "string" ||
    typeof status !== "string" ||
    !STATUSES.has(status) ||
    typeof message !== "string" ||
    typeof durationMs !== "number" ||
    typeof checkedAt !== "string"
  ) {
    return null;
  }
  return {
    id,
    label,
    group,
    status,
    message,
    ...(typeof value.error === "string" ? { error: value.error } : {}),
    durationMs,
    checkedAt,
  };
}

export function parseHealthReport(value: unknown): HealthReportView | null {
  if (!isRecord(value)) return null;
  const { status, generatedAt, uptimeMs, checks } = value;
  if (
    typeof status !== "string" ||
    !STATUSES.has(status) ||
    typeof generatedAt !== "string" ||
    typeof uptimeMs !== "number" ||
    !Array.isArray(checks)
  ) {
    return null;
  }
  const parsed = checks.map(parseCheck).filter((check): check is HealthCheckView => check !== null);
  return { status, generatedAt, uptimeMs, checks: parsed };
}

async function read(fetchImpl: typeof fetch, path: string, init?: RequestInit) {
  try {
    const response = await fetchImpl(path, init ?? { headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    return parseHealthReport(await response.json());
  } catch {
    return null;
  }
}

export function fetchHealthReport(
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<HealthReportView | null> {
  return read(fetchImpl, "/api/health", { signal, headers: { Accept: "application/json" } });
}

export function recheckHealth(
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<HealthReportView | null> {
  return read(fetchImpl, "/api/health/recheck", {
    method: "POST",
    signal,
    headers: { Accept: "application/json" },
  });
}
