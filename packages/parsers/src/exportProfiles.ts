import { CANVAS_DIMENSIONS, type CanvasResolution } from "./types.js";

/**
 * Platform export profiles: the named, opinionated render settings behind the
 * export panel's profile picker. These are application presets, not official
 * platform certification — each pins the canvas size, frame rate, container
 * and codecs the built-in render pipeline already produces (MP4/H.264 +
 * AAC 48 kHz stereo, which every target here accepts), so a profile is a
 * bundle of existing render-route fields, never a separate encode path.
 *
 * `resolution` is a parsers canvas preset; the producer renders it as an
 * exact integer upscale of the authored composition (DPR), so a profile can
 * only deliver its size when the composition's aspect matches and its size
 * divides the target evenly — otherwise the render keeps the authored size
 * rather than stretching or cropping the source.
 */
export const EXPORT_PROFILE_IDS = [
  "reels",
  "stories",
  "shorts",
  "tiktok",
  "landscape",
  "square",
] as const;
export type ExportProfileId = (typeof EXPORT_PROFILE_IDS)[number];

export interface ExportProfile {
  id: ExportProfileId;
  /** Width × height the profile targets, in pixels. */
  width: number;
  height: number;
  /** Canvas preset the render route is asked for. */
  resolution: CanvasResolution;
  fps: 24 | 30 | 60;
  format: "mp4";
  videoCodec: "h264";
  pixelFormat: "yuv420p";
  audioCodec: "aac";
  audioSampleRate: 48000;
  audioBitrate: "192k";
  quality: "standard" | "high";
}

function profile(
  id: ExportProfileId,
  resolution: CanvasResolution,
  fps: ExportProfile["fps"],
  quality: ExportProfile["quality"],
): ExportProfile {
  const { width, height } = CANVAS_DIMENSIONS[resolution];
  return {
    id,
    width,
    height,
    resolution,
    fps,
    format: "mp4",
    videoCodec: "h264",
    pixelFormat: "yuv420p",
    audioCodec: "aac",
    audioSampleRate: 48000,
    audioBitrate: "192k",
    quality,
  };
}

export const EXPORT_PROFILES: Readonly<Record<ExportProfileId, ExportProfile>> = {
  // 1080×1920 vertical, 30 fps: the size Reels/Stories/TikTok ingest natively.
  reels: profile("reels", "portrait", 30, "standard"),
  stories: profile("stories", "portrait", 30, "standard"),
  shorts: profile("shorts", "portrait", 60, "standard"),
  tiktok: profile("tiktok", "portrait", 30, "standard"),
  landscape: profile("landscape", "landscape", 30, "high"),
  square: profile("square", "square", 30, "standard"),
};

export function isExportProfileId(value: unknown): value is ExportProfileId {
  return typeof value === "string" && (EXPORT_PROFILE_IDS as readonly string[]).includes(value);
}

export function getExportProfile(id: unknown): ExportProfile | undefined {
  return isExportProfileId(id) ? EXPORT_PROFILES[id] : undefined;
}

/**
 * Whether a composition of `dims` can be rendered at the profile's exact size:
 * same aspect (cross-multiplied, no float drift) and an integer upscale, the
 * same rule the producer enforces (`outputResolutionCompatibility`). A profile
 * that fails this is withheld/disabled in the UI instead of producing a
 * stretched or unexpectedly small file.
 */
export function exportProfileApplies(
  profile: ExportProfile,
  dims: { width: number; height: number } | null | undefined,
): boolean {
  if (dims == null) return true;
  if (profile.width * dims.height !== profile.height * dims.width) return false;
  if (profile.width < dims.width || profile.height < dims.height) return false;
  return (
    Number.isInteger(profile.width / dims.width) &&
    Number.isInteger(profile.height / dims.height)
  );
}
