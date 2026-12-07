#!/usr/bin/env bun
/**
 * Checks this machine for the tools Adbibe needs. Read-only: installs nothing
 * and changes no configuration.
 *
 *   bun scripts/verify-environment.ts
 *   bun scripts/verify-environment.ts --json
 *
 * Exit code 0 when every required check passes, 1 otherwise.
 */
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

type Status = "PASS" | "WARN" | "FAIL";

interface Result {
  id: string;
  status: Status;
  detail: string;
}

const results: Result[] = [];
const record = (id: string, status: Status, detail: string) => results.push({ id, status, detail });

function run(command: string, args: string[]): { ok: boolean; out: string } {
  const result = spawnSync(command, args, { encoding: "utf8", timeout: 20_000, windowsHide: true });
  if (result.error) return { ok: false, out: result.error.message };
  return { ok: result.status === 0, out: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim() };
}

function firstLine(text: string): string {
  return text.split(/\r?\n/).find((line) => line.trim().length > 0)?.trim() ?? "";
}

// ── Runtime ────────────────────────────────────────────────────────────────
const bunVersion = process.versions.bun;
if (bunVersion) record("bun", "PASS", `running under Bun ${bunVersion}`);
else {
  const bun = run("bun", ["--version"]);
  record("bun", bun.ok ? "PASS" : "FAIL", bun.ok ? `Bun ${firstLine(bun.out)}` : "bun not found");
}

const node = run("node", ["--version"]);
record(
  "node",
  node.ok ? "PASS" : "WARN",
  node.ok
    ? `Node ${firstLine(node.out)} (packages/cli declares engines.node >= 22)`
    : "node not found - scripts that call `node` need Node.js 22+; the app and tests run under Bun",
);

// ── Media tools ────────────────────────────────────────────────────────────
for (const [id, command, args] of [
  ["ffmpeg", "ffmpeg", ["-version"]],
  ["ffprobe", "ffprobe", ["-version"]],
] as const) {
  const result = run(command, [...args]);
  record(
    id,
    result.ok ? "PASS" : "FAIL",
    result.ok ? firstLine(result.out) : `${command} not found on PATH (set HYPERFRAMES_${id.toUpperCase()}_PATH)`,
  );
}

// ── Browser capture ────────────────────────────────────────────────────────
const browserCandidates = [
  process.env.HYPERFRAMES_BROWSER_PATH,
  process.env.CHROME_PATH,
  process.env.PUPPETEER_EXECUTABLE_PATH,
  process.env.PRODUCER_HEADLESS_SHELL_PATH,
].filter((value): value is string => Boolean(value));

const cachedShellRoot = join(homedir(), ".cache", "hyperframes", "chrome", "chrome-headless-shell");
let browser: { source: string; version: string } | null = null;
for (const candidate of browserCandidates) {
  if (!existsSync(candidate)) continue;
  const version = run(candidate, ["--version"]);
  browser = { source: candidate, version: firstLine(version.out) || "unknown version" };
  break;
}
if (!browser && existsSync(cachedShellRoot)) {
  browser = { source: cachedShellRoot, version: "chrome-headless-shell cache present" };
}
if (!browser) {
  for (const command of ["chromium", "chromium-browser", "google-chrome", "chrome"]) {
    const version = run(command, ["--version"]);
    if (version.ok) {
      browser = { source: command, version: firstLine(version.out) };
      break;
    }
  }
}
record(
  "browser",
  browser ? "PASS" : "FAIL",
  browser
    ? `${browser.version} (${browser.source})`
    : "No Chrome/Chromium found: set HYPERFRAMES_BROWSER_PATH or run `hyperframes browser ensure`",
);

// ── Workspace ──────────────────────────────────────────────────────────────
const root = process.cwd();
const lock = join(root, "bun.lock");
record("bun-lockfile", existsSync(lock) ? "PASS" : "FAIL", existsSync(lock) ? lock : "bun.lock missing");
const installed = existsSync(join(root, "node_modules"));
record(
  "dependencies",
  installed ? "PASS" : "FAIL",
  installed ? "node_modules present (bun install)" : "node_modules missing - run `bun install`",
);

// ── Optional: Docker ──────────────────────────────────────────────────────
const docker = run("docker", ["--version"]);
const dockerInfo = docker.ok ? run("docker", ["info", "--format", "{{.ServerVersion}}"]) : { ok: false, out: "" };
record(
  "docker",
  dockerInfo.ok ? "PASS" : "WARN",
  dockerInfo.ok
    ? `Docker ${firstLine(docker.out)} (daemon reachable)`
    : docker.ok
      ? `Docker CLI present but the daemon is not reachable`
      : "Docker not installed (only needed for the Docker dev environment)",
);

// ── Report ────────────────────────────────────────────────────────────────
if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ results }, null, 2));
} else {
  for (const { id, status, detail } of results) {
    console.log(`${status.padEnd(4)} ${id.padEnd(13)} ${detail}`);
  }
}
const failed = results.filter((result) => result.status === "FAIL");
if (failed.length > 0) {
  console.error(`\n${failed.length} required check(s) failed. See docs/developer-handoff/SYSTEM_DEPENDENCIES.md`);
  process.exit(1);
}
