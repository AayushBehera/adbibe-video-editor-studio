import { describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHealthService, type HealthCheckContext } from "./service";

const NOW = 1_700_000_000_000;

function context(overrides: Partial<HealthCheckContext> = {}): HealthCheckContext {
  return {
    env: {},
    platform: "linux",
    homeDir: () => tmpdir(),
    now: () => NOW,
    run: (command) => ({ ok: true, stdout: `${command} version 1.0`, stderr: "" }),
    ...overrides,
  };
}

describe("createHealthService", () => {
  it("reports NOT_TESTED before any check has run", () => {
    const service = createHealthService({ context: context(), periodicIntervalMs: 0 });

    expect(service.report().status).toBe("NOT_TESTED");
    expect(service.report().checks).toEqual([]);
  });

  it("records a real timestamp and duration for every check", async () => {
    const service = createHealthService({ context: context(), periodicIntervalMs: 0 });

    const report = await service.runChecks();

    expect(report.checks.length).toBeGreaterThan(0);
    expect(report.generatedAt).toBe(new Date(NOW).toISOString());
    for (const check of report.checks) {
      expect(check.checkedAt).toBe(new Date(NOW).toISOString());
      expect(check.durationMs).toBeGreaterThanOrEqual(0);
      expect(check.message.length).toBeGreaterThan(0);
    }
  });

  it("fails the overall report when ffmpeg cannot be executed", async () => {
    const service = createHealthService({
      context: context({
        run: (command) =>
          command === "ffmpeg"
            ? { ok: false, stdout: "", stderr: "", error: "ENOENT" }
            : { ok: true, stdout: `${command} version 1.0`, stderr: "" },
      }),
      periodicIntervalMs: 0,
    });

    const report = await service.runChecks();

    expect(report.checks.find((check) => check.id === "ffmpeg")?.status).toBe("FAIL");
    expect(report.status).toBe("FAIL");
  });

  it("blocks chrome but does not fail overall when no Chrome binary is configured", async () => {
    const service = createHealthService({
      context: context({
        env: { CHROME_PATH: "/definitely/not/chrome" },
        run: (command) =>
          command === "/definitely/not/chrome"
            ? { ok: false, stdout: "", stderr: "", error: "ENOENT" }
            : { ok: true, stdout: `${command} version 1.0`, stderr: "" },
      }),
      periodicIntervalMs: 0,
    });

    const report = await service.runChecks();

    expect(report.checks.find((check) => check.id === "chrome")?.status).toBe("BLOCKED");
    expect(report.status).toBe("DEGRADED");
  });

  it("reports NOT_CONFIGURED instead of a false success when no AI key is present", async () => {
    const service = createHealthService({ context: context(), periodicIntervalMs: 0 });

    const report = await service.runChecks();

    const ai = report.checks.find((check) => check.id === "aiProviders");
    expect(ai?.status).toBe("NOT_CONFIGURED");
    expect(ai?.message).toContain("no provider key");
  });

  it("recognizes the Adbibe agent-settings environment variable", async () => {
    const settingsDir = mkdtempSync(join(tmpdir(), "adbibe-health-settings-"));
    try {
      writeFileSync(
        join(settingsDir, "provider-credentials.json"),
        JSON.stringify({ version: 1, apiKeys: { google: "gemini-secret" } }),
        "utf8",
      );
      const service = createHealthService({
        context: context({ env: { ADBIBE_AGENT_SETTINGS_DIR: settingsDir } }),
        periodicIntervalMs: 0,
      });
      const report = await service.runChecks();
      const ai = report.checks.find((check) => check.id === "aiProviders");
      expect(ai?.status).toBe("PASS");
      expect(ai?.details).toMatchObject({ providers: ["google"] });
      expect(JSON.stringify(report)).not.toContain("gemini-secret");
    } finally {
      rmSync(settingsDir, { recursive: true, force: true });
    }
  });

  it("recognizes provider keys saved through Adbibe settings without exposing their values", async () => {
    const settingsDir = mkdtempSync(join(tmpdir(), "adbibe-health-settings-"));
    try {
      mkdirSync(settingsDir, { recursive: true });
      writeFileSync(
        join(settingsDir, "provider-credentials.json"),
        JSON.stringify({ version: 1, apiKeys: { google: "gemini-secret", openai: "openai-secret" } }),
        "utf8",
      );
      const service = createHealthService({
        context: context({ env: { OPENVIDS_AGENT_SETTINGS_DIR: settingsDir } }),
        periodicIntervalMs: 0,
      });

      const report = await service.runChecks();
      const ai = report.checks.find((check) => check.id === "aiProviders");

      expect(ai?.status).toBe("PASS");
      expect(ai?.details).toMatchObject({ providers: ["google", "openai"] });
      expect(JSON.stringify(report)).not.toContain("gemini-secret");
      expect(JSON.stringify(report)).not.toContain("openai-secret");
    } finally {
      rmSync(settingsDir, { recursive: true, force: true });
    }
  });

  it("never leaks secret values into a report", async () => {
    const service = createHealthService({
      context: context({ env: { GEMINI_API_KEY: "super-secret-value" } }),
      periodicIntervalMs: 0,
    });

    const report = await service.runChecks();

    expect(JSON.stringify(report)).not.toContain("super-secret-value");
    expect(report.checks.find((check) => check.id === "aiProviders")?.status).toBe("PASS");
  });

  it("honours the render engine's native ffmpeg environment override", async () => {
    const service = createHealthService({
      context: context({
        env: { HYPERFRAMES_FFMPEG_PATH: "C:\\tools\\ffmpeg.exe" },
        run: (command) =>
          command === "C:\\tools\\ffmpeg.exe"
            ? { ok: true, stdout: "ffmpeg version 8.1.2", stderr: "" }
            : { ok: false, stdout: "", stderr: "", error: "ENOENT" },
      }),
      periodicIntervalMs: 0,
    });

    const report = await service.runChecks();

    expect(report.checks.find((check) => check.id === "ffmpeg")).toMatchObject({
      status: "PASS",
      details: { path: "C:\\tools\\ffmpeg.exe" },
    });
  });

  it("runs startup diagnostics automatically on start", async () => {
    const service = createHealthService({ context: context(), periodicIntervalMs: 0 });

    const report = await service.start();

    expect(report.checks.some((check) => check.id === "storage")).toBe(true);
    expect(service.report()).toEqual(report);
  });

  it("reports the actual lazy agent gateway lifecycle instead of checking a parent-process token", async () => {
    const running = createHealthService({
      context: context({ agentRuntimeStatus: () => "running" }),
      periodicIntervalMs: 0,
    });
    const runningReport = await running.runChecks();
    expect(runningReport.checks.find((check) => check.id === "agentRuntime")).toMatchObject({
      status: "PASS",
      message: "the local agent runtime process is running",
    });

    const stopped = createHealthService({
      context: context({ agentRuntimeStatus: () => "stopped" }),
      periodicIntervalMs: 0,
    });
    const stoppedReport = await stopped.runChecks();
    expect(stoppedReport.checks.find((check) => check.id === "agentRuntime")?.status).toBe("NOT_TESTED");
  });

  it("uses ADBIBE_HOME as the storage root when configured", async () => {
    const configuredRoot = tmpdir();
    const service = createHealthService({
      context: {
        env: { ADBIBE_HOME: configuredRoot },
        platform: "linux",
        now: () => NOW,
        run: (command) => ({ ok: true, stdout: `${command} version 1.0`, stderr: "" }),
      },
      periodicIntervalMs: 0,
    });

    const report = await service.runChecks();

    expect(report.checks.find((check) => check.id === "storage")?.details).toMatchObject({
      root: configuredRoot,
    });
  });
});
