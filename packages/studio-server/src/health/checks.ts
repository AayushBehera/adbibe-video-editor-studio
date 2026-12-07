import { spawnSync } from "node:child_process";
import { accessSync, constants, readFileSync } from "node:fs";
import { join } from "node:path";
import { appDataDir } from "../app/dataRoot.js";
import type { HealthCheck, HealthCheckContext, HealthCheckOutcome } from "./types.js";

const AI_KEY_NAMES = [
  "GEMINI_API_KEY",
  "GOOGLE_API_KEY",
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "OPENROUTER_API_KEY",
  "GROQ_API_KEY",
] as const;

// Prefer the names the render engine itself reads, so health never disagrees with rendering.
const CHROME_PATH_KEYS = [
  "HYPERFRAMES_BROWSER_PATH",
  "CHROME_PATH",
  "CHROME_BIN",
  "PUPPETEER_EXECUTABLE_PATH",
] as const;

export function defaultRun(command: string, args: readonly string[]) {
  const result = spawnSync(command, [...args], {
    encoding: "utf8",
    timeout: 5_000,
    windowsHide: true,
  });
  const stdout = result.stdout ?? "";
  const stderr = result.stderr ?? "";
  if (result.error) return { ok: false, stdout, stderr, error: result.error.message };
  if (result.status !== 0) return { ok: false, stdout, stderr, error: `exit ${result.status}` };
  return { ok: true, stdout, stderr };
}

function firstLine(value: string): string {
  const line = value.split(/\r?\n/, 1)[0] ?? "";
  return line.trim().slice(0, 200);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function binaryCheck(
  id: string,
  label: string,
  envKeys: readonly string[],
  command: string,
): HealthCheck {
  return {
    id,
    label,
    group: "dependency",
    run(context: HealthCheckContext): HealthCheckOutcome {
      const configured = envKeys.map((key) => context.env[key]).find(Boolean);
      const path = configured || command;
      const result = context.run(path, ["-version"]);
      if (!result.ok) {
        return {
          status: "FAIL",
          message: `${label} is unavailable at ${path}`,
          error: result.error ?? firstLine(result.stderr) ?? "command failed",
          details: { path },
        };
      }
      const version = firstLine(result.stdout || result.stderr);
      return {
        status: "PASS",
        message: `${label} is available${version ? `: ${version}` : ""}`,
        details: { path, version },
      };
    },
  };
}

function defaultChromeCandidates(platform: NodeJS.Platform): string[] {
  if (platform === "win32") {
    return [
      "chrome",
      "chrome.exe",
      "msedge",
      "msedge.exe",
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    ];
  }
  if (platform === "darwin") {
    return ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "google-chrome"];
  }
  return ["google-chrome", "chromium", "chromium-browser", "chrome"];
}

export const BUILT_IN_CHECKS: HealthCheck[] = [
  {
    id: "storage",
    label: "Storage",
    group: "storage",
    run(context): HealthCheckOutcome {
      const root = context.homeDir();
      try {
        accessSync(root, constants.R_OK | constants.W_OK);
        return {
          status: "PASS",
          message: `storage root is readable and writable: ${root}`,
          details: { root },
        };
      } catch (error) {
        return {
          status: "FAIL",
          message: `storage root is not writable: ${root}`,
          error: errorMessage(error),
          details: { root },
        };
      }
    },
  },
  binaryCheck("ffmpeg", "FFmpeg", ["HYPERFRAMES_FFMPEG_PATH", "FFMPEG_PATH"], "ffmpeg"),
  binaryCheck("ffprobe", "FFprobe", ["HYPERFRAMES_FFPROBE_PATH", "FFPROBE_PATH"], "ffprobe"),
  {
    id: "chrome",
    label: "Chrome headless",
    group: "dependency",
    run(context): HealthCheckOutcome {
      const configured = CHROME_PATH_KEYS.map((key) => context.env[key]).filter(
        (value): value is string => Boolean(value && value.trim()),
      );
      const candidates = configured.length ? configured : defaultChromeCandidates(context.platform);
      for (const candidate of candidates) {
        const result = context.run(candidate, ["--version"]);
        if (result.ok) {
          return {
            status: "PASS",
            message: `Chrome is available${firstLine(result.stdout) ? `: ${firstLine(result.stdout)}` : ""}`,
            details: { path: candidate },
          };
        }
      }
      return {
        status: "BLOCKED",
        message:
          "Chrome headless is not available; Chrome-based capture and rendering are disabled",
        details: { candidates },
      };
    },
  },
  {
    id: "aiProviders",
    label: "AI providers",
    group: "ai",
    run(context): HealthCheckOutcome {
      const environmentProviders = AI_KEY_NAMES.filter((name) => {
        const value = context.env[name];
        return typeof value === "string" && value.trim().length > 0;
      });
      const configuredSettingsDir =
        context.env.ADBIBE_AGENT_SETTINGS_DIR?.trim() ||
        context.env.OPENVIDS_AGENT_SETTINGS_DIR?.trim();
      const settingsDir = configuredSettingsDir || appDataDir("agent");
      let storedProviders: string[] = [];
      let credentialFileUnreadable = false;
      try {
        const stored: unknown = JSON.parse(
          readFileSync(join(settingsDir, "provider-credentials.json"), "utf8"),
        );
        if (typeof stored === "object" && stored !== null && "apiKeys" in stored) {
          const apiKeys = stored.apiKeys;
          if (typeof apiKeys === "object" && apiKeys !== null && !Array.isArray(apiKeys)) {
            storedProviders = Object.entries(apiKeys)
              .filter(([, value]) => typeof value === "string" && value.trim().length > 0)
              .map(([provider]) => provider);
          }
        }
      } catch (error) {
        // A missing file is the normal unconfigured state. Permission or parse errors are not
        // interpreted as proof that no key exists.
        credentialFileUnreadable =
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code !== "ENOENT";
      }
      const configured = [...new Set([...environmentProviders, ...storedProviders])];
      if (configured.length === 0 && credentialFileUnreadable) {
        return {
          status: "NOT_TESTED",
          message: "provider credential settings could not be inspected",
          details: {
            settingsDirectoryConfigured: Boolean(
              context.env.ADBIBE_AGENT_SETTINGS_DIR || context.env.OPENVIDS_AGENT_SETTINGS_DIR,
            ),
          },
        };
      }
      if (configured.length === 0) {
        return {
          status: "NOT_CONFIGURED",
          message: "no provider key configured in the environment or Adbibe agent settings",
          details: { providers: [] },
        };
      }
      return {
        status: "PASS",
        message: `${configured.length} provider credential source(s) configured; authentication is verified by the agent runtime`,
        // Provider identifiers only. Credential values are never copied into a report.
        details: { providers: configured },
      };
    },
  },
  {
    id: "agentRuntime",
    label: "Agent runtime",
    group: "runtime",
    run(context): HealthCheckOutcome {
      const gatewayStatus = context.agentRuntimeStatus?.();
      if (gatewayStatus === "running") {
        return { status: "PASS", message: "the local agent runtime process is running" };
      }
      if (gatewayStatus === "starting") {
        return { status: "NOT_TESTED", message: "the local agent runtime is starting" };
      }
      if (gatewayStatus === "failed") {
        return {
          status: "FAIL",
          message: "the local agent runtime failed; inspect the runtime logs before retrying",
        };
      }
      if (gatewayStatus === "stopped") {
        return {
          status: "NOT_TESTED",
          message: "the local agent runtime starts on demand and is currently stopped",
        };
      }
      if (gatewayStatus === null) {
        return {
          status: "NOT_CONFIGURED",
          message: "this Studio host has no local agent runtime gateway",
        };
      }
      return {
        status: "NOT_TESTED",
        message: "agent runtime gateway status is not exposed by this host",
      };
    },
  },
  {
    id: "database",
    label: "Database",
    group: "database",
    run(context): HealthCheckOutcome {
      const url = context.env.DATABASE_URL ?? context.env.ADBIBE_DATABASE_URL;
      if (!url || !url.trim()) {
        return {
          status: "NOT_CONFIGURED",
          message: "no DATABASE_URL configured; projects and media persist on the filesystem",
        };
      }
      return {
        status: "NOT_TESTED",
        message:
          "DATABASE_URL is set but no database driver is wired; connectivity is not verified",
        details: { configured: true },
      };
    },
  },
];
