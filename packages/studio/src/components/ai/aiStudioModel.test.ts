import { describe, expect, it } from "vitest";
import {
  assetKind,
  briefIsReady,
  buildDirectorPrompt,
  EMPTY_BRIEF,
  formatBytes,
  readBrief,
  stageCompletion,
  writeBrief,
  type AiAsset,
} from "./aiStudioModel";

function memoryStorage(): Pick<Storage, "getItem" | "setItem"> {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

function asset(overrides: Partial<AiAsset> = {}): AiAsset {
  return {
    id: "a1",
    file: new File(["x"], "take-01.mp4", { type: "video/mp4" }),
    name: "take-01.mp4",
    kind: "video",
    size: 1024,
    status: "ready",
    path: "assets/take-01.mp4",
    ...overrides,
  };
}

describe("assetKind", () => {
  it("reads the MIME type first and falls back to the extension", () => {
    expect(assetKind({ type: "video/mp4", name: "clip" })).toBe("video");
    expect(assetKind({ type: "application/octet-stream", name: "clip.MOV" })).toBe("video");
    expect(assetKind({ type: "", name: "still.webp" })).toBe("image");
    expect(assetKind({ type: "", name: "voice.mp3" })).toBe("audio");
    expect(assetKind({ type: "text/plain", name: "notes.txt" })).toBe("other");
  });
});

describe("formatBytes", () => {
  it("uses readable units and never invents a size", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(3.9 * 1024 * 1024)).toBe("3.9 MB");
    expect(formatBytes(Number.NaN)).toBe("0 B");
  });
});

describe("brief", () => {
  it("is ready only once the prompt says something", () => {
    expect(briefIsReady(EMPTY_BRIEF)).toBe(false);
    expect(briefIsReady({ ...EMPTY_BRIEF, prompt: "   " })).toBe(false);
    expect(briefIsReady({ ...EMPTY_BRIEF, prompt: "A 15s teaser" })).toBe(true);
  });

  it("round-trips through storage and survives a broken entry", () => {
    const storage = memoryStorage();
    const brief = { ...EMPTY_BRIEF, prompt: "Launch teaser", tone: "warm" };
    writeBrief(storage, brief);
    expect(readBrief(storage)).toEqual(brief);

    storage.setItem("adbibe.aiStudio.brief", "{not json");
    expect(readBrief(storage)).toEqual(EMPTY_BRIEF);

    storage.setItem("adbibe.aiStudio.brief", JSON.stringify({ prompt: 42 }));
    expect(readBrief(storage).prompt).toBe("");
  });
});

describe("buildDirectorPrompt", () => {
  it("carries the brief, the format and only uploaded media", () => {
    const prompt = buildDirectorPrompt(
      { ...EMPTY_BRIEF, prompt: "Launch teaser", platform: "reels", duration: "15" },
      [asset(), asset({ id: "a2", status: "uploading", path: undefined })],
    );
    expect(prompt).toContain("Creative brief: Launch teaser");
    expect(prompt).toContain("Target format: Reels / Shorts / TikTok (9:16)");
    expect(prompt).toContain("Target length: 15s");
    expect(prompt).toContain("take-01.mp4 (assets/take-01.mp4)");
    expect(prompt).not.toContain("a2");
    expect(prompt).toContain("Wait for my approval");
  });
});

describe("stageCompletion", () => {
  it("marks a stage done only when the real thing exists", () => {
    expect(
      stageCompletion({ mediaCount: 0, briefReady: false, directorReady: false, renderCount: 0 }),
    ).toEqual({ media: false, brief: false, director: false, deliver: false });
    expect(
      stageCompletion({ mediaCount: 2, briefReady: true, directorReady: true, renderCount: 1 }),
    ).toEqual({ media: true, brief: true, director: true, deliver: true });
  });
});
