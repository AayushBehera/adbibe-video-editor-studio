import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { appDataDir } from "./dataRoot.js";

describe("appDataDir", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses the Adbibe directory for new installs", () => {
    const home = mkdtempSync(join(tmpdir(), "adbibe-home-"));
    try {
      vi.stubEnv(process.platform === "win32" ? "USERPROFILE" : "HOME", home);
      vi.stubEnv("ADBIBE_HOME", "");
      vi.stubEnv("OPENVIDS_HOME", "");
      expect(appDataDir("agent")).toBe(join(home, ".adbibe", "agent"));
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });

  it("reuses the legacy directory when it is the only existing copy", () => {
    const home = mkdtempSync(join(tmpdir(), "adbibe-home-"));
    try {
      vi.stubEnv(process.platform === "win32" ? "USERPROFILE" : "HOME", home);
      vi.stubEnv("ADBIBE_HOME", "");
      vi.stubEnv("OPENVIDS_HOME", "");
      mkdirSync(join(home, ".openvids", "agent"), { recursive: true });
      expect(appDataDir("agent")).toBe(join(home, ".openvids", "agent"));
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });

  it("prefers the Adbibe directory when both copies exist", () => {
    const home = mkdtempSync(join(tmpdir(), "adbibe-home-"));
    try {
      vi.stubEnv(process.platform === "win32" ? "USERPROFILE" : "HOME", home);
      vi.stubEnv("ADBIBE_HOME", "");
      vi.stubEnv("OPENVIDS_HOME", "");
      mkdirSync(join(home, ".openvids", "agent"), { recursive: true });
      mkdirSync(join(home, ".adbibe", "agent"), { recursive: true });
      expect(appDataDir("agent")).toBe(join(home, ".adbibe", "agent"));
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });

  it("honors ADBIBE_HOME and the legacy OPENVIDS_HOME alias", () => {
    vi.stubEnv("ADBIBE_HOME", "/data/adbibe");
    vi.stubEnv("OPENVIDS_HOME", "/data/legacy");
    expect(appDataDir("voice")).toBe(join("/data/adbibe", "voice"));

    vi.stubEnv("ADBIBE_HOME", "");
    expect(appDataDir("voice")).toBe(join("/data/legacy", "voice"));
  });
});
