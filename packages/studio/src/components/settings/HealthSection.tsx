import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "../../i18n";
import { Pill } from "../ui/Status";
import { fetchHealthReport, recheckHealth, type HealthReportView } from "./healthApi";
import { SettingsGroup, SettingsPage, SettingsRow, SettingsUnavailable } from "./settingsLayout";

const REFRESH_MS = 30_000;
const REQUEST_TIMEOUT_MS = 5_000;

function toneFor(status: string): "accent" | "warning" | "outline" {
  if (status === "PASS") return "accent";
  if (status === "FAIL" || status === "DEGRADED" || status === "BLOCKED") return "warning";
  return "outline";
}

/** Live operational status, read only from /api/health. Never renders canned values. */
export function HealthSection() {
  const { t } = useTranslation();
  const [report, setReport] = useState<HealthReportView | null>(null);
  const [checking, setChecking] = useState(true);
  const [unreachable, setUnreachable] = useState(false);
  const mounted = useRef(true);
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(async (recheck = false) => {
    controller.current?.abort();
    const nextController = new AbortController();
    controller.current = nextController;
    const timeout = setTimeout(() => nextController.abort(), REQUEST_TIMEOUT_MS);
    setChecking(true);
    try {
      const next = recheck
        ? await recheckHealth(fetch, nextController.signal)
        : await fetchHealthReport(fetch, nextController.signal);
      if (!mounted.current || controller.current !== nextController) return;
      setReport(next);
      setUnreachable(next === null);
    } finally {
      clearTimeout(timeout);
      // A timeout should release the spinner. A superseded request must not
      // clear the checking state owned by the newer request.
      if (mounted.current && controller.current === nextController) setChecking(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => {
      mounted.current = false;
      clearInterval(timer);
      controller.current?.abort();
    };
  }, [load]);

  return (
    <SettingsPage
      title={t("settings.section.health")}
      lede={t("settings.health.lede")}
      meta={
        <button
          type="button"
          disabled={checking}
          onClick={() => void load(true)}
          className="cursor-pointer rounded-md border border-border-strong px-2 py-1 text-xs text-fg-2 hover:text-fg disabled:opacity-50"
        >
          {checking ? t("settings.health.checking") : t("settings.health.recheck")}
        </button>
      }
    >
      {!report ? (
        <SettingsUnavailable
          message={unreachable ? t("settings.health.unavailable") : t("settings.health.empty")}
        />
      ) : (
        <SettingsGroup label={t("settings.health.overall")} note={report.status}>
          <SettingsRow label={t("settings.health.lastChecked")} hint={report.generatedAt}>
            <Pill tone={toneFor(report.status)}>{report.status}</Pill>
          </SettingsRow>
          {report.checks.length === 0 ? (
            <SettingsRow label={t("settings.health.none")} />
          ) : (
            report.checks.map((check) => (
              <SettingsRow key={check.id} label={check.label} hint={check.message}>
                <div className="flex items-center gap-2">
                  <span className="text-xs tabular-nums text-fg-3">{check.durationMs}ms</span>
                  <Pill tone={toneFor(check.status)}>{check.status}</Pill>
                </div>
                {check.error && (
                  <span className="col-span-2 break-all text-xs text-fg-3">{check.error}</span>
                )}
              </SettingsRow>
            ))
          )}
        </SettingsGroup>
      )}
    </SettingsPage>
  );
}
