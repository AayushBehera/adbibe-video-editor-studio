// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { MediaFacts } from "./mediaFacts.js";

const roots: string[] = [];
function makeRoot() {
  const dir = mkdtempSync(join(tmpdir(), "openvids-mediafacts-"));
  roots.push(dir);
  return dir;
}
afterEach(() => {
  for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true });
});

describe("MediaFacts.peek", () => {
  it("returns undefined when cached file changed on disk (D6 stale-data guard)", async () => {
    const root = makeRoot();
    const rel = "assets/clip.mp4";
    const abs = join(root, rel);
    mkdirSync(join(root, "assets"), { recursive: true });
    writeFileSync(abs, "old");
    const facts = new MediaFacts(async () => ({
      kind: "video",
      durationSeconds: 1,
      width: 10,
      height: 10,
      hasAudio: false,
      color: { dynamicRange: "sdr", hdrTransfer: null, label: "SDR", isHdr: false },
    }));
    const first = await facts.read(root, rel);
    expect(first?.duration).toBe(1);
    expect(facts.peek(root, rel)?.duration).toBe(1);

    // Replace contents/size; peek must not return stale metadata.
    writeFileSync(abs, "new-longer-content");
    utimesSync(abs, new Date(Date.now() + 5000), new Date(Date.now() + 5000));
    expect(facts.peek(root, rel)).toBeUndefined();
  });
});
