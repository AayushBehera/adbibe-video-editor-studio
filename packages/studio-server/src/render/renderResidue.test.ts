// @vitest-environment node
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { hostname, tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { sweepRenderResidue } from "./renderResidue.js";

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const MARKER = ".hf-owner.json";
const HOUR = 60 * 60_000;

function rendersDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "hf-renders-residue-"));
  dirs.push(dir);
  return dir;
}

function owned(renders: string, name: string, pid: number, ageMs: number): string {
  const dir = join(renders, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "staged.mp4"), "partial");
  const marker = join(dir, MARKER);
  writeFileSync(marker, JSON.stringify({ pid, host: hostname(), startedAt: Date.now() }));
  const beat = new Date(Date.now() - ageMs);
  utimesSync(marker, beat, beat);
  return dir;
}

function deadPid(): number {
  const { pid } = spawnSync(process.execPath, ["-e", ""]);
  return pid;
}

const STAGING = ".audit_2026-12-07_01-00-00.hf-transaction-ab12CD";
const SCRATCH = "work-51a89e93-16f3-4816-a55c-abe4d1483bcf-uiMdMV";

describe("sweepRenderResidue", () => {
  it("removes abandoned transaction/scratch dirs but keeps completed renders and active dirs", () => {
    const renders = rendersDir();
    owned(renders, STAGING, deadPid(), 1000);
    owned(renders, SCRATCH, deadPid(), 1000);
    owned(renders, ".active_2026-12-07_01-00-00.hf-transaction-aa11BB", process.pid, 5_000);
    writeFileSync(join(renders, "final.mp4"), "video");
    writeFileSync(join(renders, "final.meta.json"), "{}");
    mkdirSync(join(renders, "work-notes"));

    const removed = sweepRenderResidue(renders).sort();
    expect(removed).toEqual([SCRATCH, STAGING].sort());
    expect(existsSync(join(renders, STAGING))).toBe(false);
    expect(existsSync(join(renders, SCRATCH))).toBe(false);
    expect(existsSync(join(renders, ".active_2026-12-07_01-00-00.hf-transaction-aa11BB"))).toBe(true);
    expect(existsSync(join(renders, "final.mp4"))).toBe(true);
    expect(existsSync(join(renders, "final.meta.json"))).toBe(true);
    expect(existsSync(join(renders, "work-notes"))).toBe(true);
  });

  it("does not trust recycled pid when heartbeat is stale", () => {
    const renders = rendersDir();
    owned(renders, STAGING, process.pid, HOUR);
    expect(sweepRenderResidue(renders)).toEqual([STAGING]);
  });
});
