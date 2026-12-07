/**
 * The AI Studio's pure model: what a staged production needs to know without a
 * browser. Everything here is honest state derived from real inputs (files the
 * user picked, words they wrote, whether the Director is connected); nothing
 * simulates progress.
 */

export type AiAssetKind = "video" | "image" | "audio" | "other";
export type AiAssetStatus = "uploading" | "ready" | "error";

export interface AiAsset {
  id: string;
  file: File;
  name: string;
  kind: AiAssetKind;
  size: number;
  status: AiAssetStatus;
  /** The project path once the upload lands. */
  path?: string;
  error?: string;
}

export interface AiBrief {
  /** The creative brief: what the video is, who it is for, what it should do. */
  prompt: string;
  platform: string;
  /** Target length in seconds, as typed. */
  duration: string;
  tone: string;
  notes: string;
}

export type AiStageId = "media" | "brief" | "director" | "deliver";

export interface AiStage {
  id: AiStageId;
  label: string;
  hint: string;
}

export const AI_STAGES: readonly AiStage[] = [
  { id: "media", label: "Media", hint: "Import footage" },
  { id: "brief", label: "Brief", hint: "Set the direction" },
  { id: "director", label: "Director", hint: "Plan and produce" },
  { id: "deliver", label: "Deliver", hint: "Preview and export" },
];

export const EMPTY_BRIEF: AiBrief = {
  prompt: "",
  platform: "reels",
  duration: "15",
  tone: "",
  notes: "",
};

export const PLATFORM_OPTIONS = [
  { value: "reels", label: "Reels / Shorts / TikTok", ratio: "9:16" },
  { value: "youtube", label: "YouTube", ratio: "16:9" },
  { value: "square", label: "Feed post", ratio: "1:1" },
  { value: "landscape", label: "Landscape", ratio: "16:9" },
] as const;

const VIDEO_EXT = /\.(mp4|mov|webm|mkv|avi|m4v|mpeg|mpg)$/i;
const IMAGE_EXT = /\.(png|jpe?g|webp|gif|avif|svg|bmp)$/i;
const AUDIO_EXT = /\.(mp3|wav|aac|m4a|ogg|flac|opus)$/i;

/** The kind of media a file is, from its MIME type first and its extension second. */
export function assetKind(file: { type: string; name: string }): AiAssetKind {
  const type = file.type.toLowerCase();
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("audio/")) return "audio";
  if (VIDEO_EXT.test(file.name)) return "video";
  if (IMAGE_EXT.test(file.name)) return "image";
  if (AUDIO_EXT.test(file.name)) return "audio";
  return "other";
}

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

/** A file size a person can read: 3.9 MB, 812 KB. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = value >= 100 || unit === 0 ? 0 : 1;
  return `${value.toFixed(digits)} ${BYTE_UNITS[unit]}`;
}

export function briefIsReady(brief: AiBrief): boolean {
  return brief.prompt.trim().length > 0;
}

export function formatDuration(seconds: string): string {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return "unspecified length";
  return `${Math.round(value)}s`;
}

/**
 * The message the brief becomes in the Director's composer. It names the real
 * media and asks for a plan before production, so the first turn reviews rather
 * than silently renders.
 */
export function buildDirectorPrompt(brief: AiBrief, assets: readonly AiAsset[]): string {
  const platform = PLATFORM_OPTIONS.find((option) => option.value === brief.platform);
  const media = assets
    .filter((asset) => asset.status === "ready" && asset.path)
    .map((asset) => `${asset.name} (${asset.path})`);
  const lines = [
    "Produce a video from the media in this project.",
    "",
    `Creative brief: ${brief.prompt.trim()}`,
    platform ? `Target format: ${platform.label} (${platform.ratio})` : null,
    `Target length: ${formatDuration(brief.duration)}`,
    brief.tone.trim() ? `Tone: ${brief.tone.trim()}` : null,
    brief.notes.trim() ? `Additional instructions: ${brief.notes.trim()}` : null,
    media.length > 0 ? `Imported media: ${media.join(", ")}` : null,
    "",
    "First analyse the media and propose a plan. Wait for my approval before producing the final video.",
  ];
  return lines.filter((line) => line !== null).join("\n");
}

/**
 * The read-only summary the stage rail and the Director stage show. A stage is
 * done only when the real thing it stands for exists: imported media, a written
 * brief, a connected Director, a finished render.
 */
export function stageCompletion(input: {
  mediaCount: number;
  briefReady: boolean;
  directorReady: boolean;
  renderCount: number;
}): Record<AiStageId, boolean> {
  return {
    media: input.mediaCount > 0,
    brief: input.briefReady,
    director: input.directorReady,
    deliver: input.renderCount > 0,
  };
}

const BRIEF_STORAGE_KEY = "adbibe.aiStudio.brief";

/** A stored brief, validated field by field so a malformed entry falls back to the empty one. */
export function readBrief(storage: Pick<Storage, "getItem">): AiBrief {
  try {
    const raw = storage.getItem(BRIEF_STORAGE_KEY);
    if (!raw) return EMPTY_BRIEF;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return EMPTY_BRIEF;
    const record = parsed as Record<string, unknown>;
    const text = (key: keyof AiBrief, fallback: string) =>
      typeof record[key] === "string" ? (record[key] as string) : fallback;
    return {
      prompt: text("prompt", ""),
      platform: text("platform", EMPTY_BRIEF.platform),
      duration: text("duration", EMPTY_BRIEF.duration),
      tone: text("tone", ""),
      notes: text("notes", ""),
    };
  } catch {
    return EMPTY_BRIEF;
  }
}

export function writeBrief(storage: Pick<Storage, "setItem">, brief: AiBrief): void {
  try {
    storage.setItem(BRIEF_STORAGE_KEY, JSON.stringify(brief));
  } catch {
    // A full or blocked storage only costs the draft, never the session.
  }
}
