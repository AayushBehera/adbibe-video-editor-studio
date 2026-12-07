import { describe, expect, it } from "vitest";
import {
  EXPORT_PROFILE_IDS,
  EXPORT_PROFILES,
  exportProfileApplies,
  getExportProfile,
  isExportProfileId,
} from "./exportProfiles.js";
import { CANVAS_DIMENSIONS } from "./types.js";

describe("export profiles", () => {
  it("covers every required platform and shape", () => {
    expect(EXPORT_PROFILE_IDS).toEqual(["reels", "stories", "shorts", "tiktok", "landscape", "square"]);
    for (const id of ["reels", "stories", "shorts", "tiktok"] as const) {
      const p = EXPORT_PROFILES[id];
      expect([p.width, p.height]).toEqual([1080, 1920]);
      expect(p.resolution).toBe("portrait");
    }
    expect([EXPORT_PROFILES.landscape.width, EXPORT_PROFILES.landscape.height]).toEqual([1920, 1080]);
    expect([EXPORT_PROFILES.square.width, EXPORT_PROFILES.square.height]).toEqual([1080, 1080]);
  });

  it("pins dimensions to the canvas preset table and one codec/audio set", () => {
    for (const p of Object.values(EXPORT_PROFILES)) {
      expect({ width: p.width, height: p.height }).toEqual(CANVAS_DIMENSIONS[p.resolution]);
      expect(p.format).toBe("mp4");
      expect(p.videoCodec).toBe("h264");
      expect(p.pixelFormat).toBe("yuv420p");
      expect(p.audioCodec).toBe("aac");
      expect(p.audioSampleRate).toBe(48000);
      expect(p.audioBitrate).toBe("192k");
      expect([24, 30, 60]).toContain(p.fps);
    }
  });

  it("validates ids strictly", () => {
    expect(isExportProfileId("reels")).toBe(true);
    expect(isExportProfileId("vimeo")).toBe(false);
    expect(isExportProfileId(1080)).toBe(false);
    expect(getExportProfile("shorts")?.fps).toBe(60);
    expect(getExportProfile("nope")).toBeUndefined();
  });

  it("applies only to a matching aspect at an integer upscale", () => {
    const reels = EXPORT_PROFILES.reels;
    expect(exportProfileApplies(reels, { width: 1080, height: 1920 })).toBe(true);
    expect(exportProfileApplies(reels, { width: 540, height: 960 })).toBe(true);
    // Same aspect but a non-integer upscale (720x1280 -> 1080x1920 is 1.5x).
    expect(exportProfileApplies(reels, { width: 720, height: 1280 })).toBe(false);
    // Wrong aspect would stretch: never applies.
    expect(exportProfileApplies(reels, { width: 1920, height: 1080 })).toBe(false);
    // Larger than the target would downsample.
    expect(exportProfileApplies(reels, { width: 2160, height: 3840 })).toBe(false);
    expect(exportProfileApplies(reels, null)).toBe(true);
    expect(exportProfileApplies(EXPORT_PROFILES.square, { width: 540, height: 540 })).toBe(true);
  });
});
