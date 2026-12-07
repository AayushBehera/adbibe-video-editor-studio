// Generates the controlled non-AI audit fixtures under packages/studio/data/projects/
// (gitignored): audit-landscape (1920x1080) and audit-portrait (1080x1920).
// Each fixture is a real HyperFrames composition: a decoded <video> source, an
// <audio> track, three timed scenes with text panels, and a GSAP timeline that
// keeps motion in frame for the whole duration. Media is synthesized with the
// ffmpeg binary the app itself uses (HYPERFRAMES_FFMPEG_PATH or PATH).
// Re-running rewrites index.html/source.mp4/tone.wav deterministically; it never
// touches existing renders/ output.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const PROJECTS = join(ROOT, "packages/studio/data/projects");
const FFMPEG = process.env.HYPERFRAMES_FFMPEG_PATH || "ffmpeg";
const DURATION = 9;

function sceneHtml({ w, h, vertical }) {
  const panel = vertical
    ? "position:absolute;left:60px;right:60px;top:44%;padding:48px 40px;border-radius:28px;color:#0b1020;"
    : "position:absolute;top:300px;padding:56px 64px;border-radius:28px;color:#0b1020;";
  const titleSize = vertical ? "92px" : "96px";
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${w}, height=${h}" />
    <title>Audit fixture ${vertical ? "portrait" : "landscape"}</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <style>
      html, body { margin:0; padding:0; width:${w}px; height:${h}px; overflow:hidden; background:#10131c; font-family: Arial, sans-serif; }
      #root { position:relative; width:${w}px; height:${h}px; overflow:hidden; }
      video { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
      .panel { ${panel} max-width:${vertical ? "none" : "900px"}; box-shadow:0 24px 80px rgba(0,0,0,.45); }
      .p1 { background:linear-gradient(135deg,#ffd166,#ff8c42); }
      .p2 { background:linear-gradient(135deg,#7bdff2,#4f9dde); right:60px; left:auto; }
      .p3 { background:linear-gradient(135deg,#c3f584,#57cc99); }
      .title { font-size:${titleSize}; font-weight:800; line-height:1.02; letter-spacing:-1px; }
      .sub { font-size:${vertical ? "44px" : "48px"}; font-weight:600; margin-top:18px; }
      #runner { position:absolute; width:180px; height:64px; border-radius:32px; background:#ffffff; box-shadow:0 10px 40px rgba(0,0,0,.4); top:${vertical ? "62%" : "62%"}; left:0; }
      .badge { position:absolute; top:48px; left:60px; background:rgba(8,10,16,.72); color:#fff; font-size:40px; font-weight:700; padding:18px 28px; border-radius:999px; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-width="${w}" data-height="${h}" data-start="0" data-duration="${DURATION}">
      <video id="source" src="source.mp4" muted playsinline data-start="0" data-duration="${DURATION}" data-track-index="0"></video>
      <audio id="tone" src="tone.wav" data-start="0" data-duration="${DURATION}" data-track-index="5" data-volume="1"></audio>
      <div class="badge" data-start="0" data-duration="${DURATION}" data-track-index="4">ADBIBE AUDIT FIXTURE</div>
      <div id="panel1" class="panel p1" data-start="0" data-duration="3" data-track-index="2">
        <div class="title">SCENE ONE</div><div class="sub">Landscape &amp; portrait render proof</div>
      </div>
      <div id="panel2" class="panel p2" data-start="3" data-duration="3" data-track-index="2">
        <div class="title">SCENE TWO</div><div class="sub">Motion, cuts and text placement</div>
      </div>
      <div id="panel3" class="panel p3" data-start="6" data-duration="3" data-track-index="2">
        <div class="title">SCENE THREE</div><div class="sub">Export-ready frames and audio</div>
      </div>
      <div id="runner" data-start="0" data-duration="${DURATION}" data-track-index="3"></div>
      <script>
        const tl = gsap.timeline({ paused: true });
        tl.fromTo("#panel1", { x: ${vertical ? 0 : -140}, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "power2.out" }, 0);
        tl.to("#panel1", { opacity: 0, duration: 0.3 }, 2.7);
        tl.fromTo("#panel2", { x: ${vertical ? 0 : 140}, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "power2.out" }, 3);
        tl.to("#panel2", { opacity: 0, duration: 0.3 }, 5.7);
        tl.fromTo("#panel3", { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "power2.out" }, 6);
        tl.fromTo("#runner", { x: 40 }, { x: ${w - 260}, duration: ${DURATION}, ease: "none" }, 0);
        window.__timelines = window.__timelines || {};
        window.__timelines["main"] = tl;
      </script>
    </div>
  </body>
</html>
`;
}

function makeMedia(dir, w, h) {
  execFileSync(FFMPEG, [
    "-hide_banner", "-loglevel", "error", "-y",
    "-f", "lavfi", "-i", `testsrc2=size=${w}x${h}:rate=30:duration=${DURATION}`,
    "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
    join(dir, "source.mp4"),
  ], { stdio: "inherit" });
  // 440 Hz (0-3s) -> 554 Hz (3-6s) -> 659 Hz (6-9s): non-silent throughout, and a
  // frequency change per scene makes A/V sync observable in a spectrogram check.
  execFileSync(FFMPEG, [
    "-hide_banner", "-loglevel", "error", "-y",
    "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=3",
    "-f", "lavfi", "-i", "sine=frequency=554:sample_rate=48000:duration=3",
    "-f", "lavfi", "-i", "sine=frequency=659:sample_rate=48000:duration=3",
    "-filter_complex", "[0:a]volume=0.45[a0];[1:a]volume=0.45[a1];[2:a]volume=0.45[a2];[a0][a1][a2]concat=n=3:v=0:a=1[out]",
    "-map", "[out]", "-ac", "2", join(dir, "tone.wav"),
  ], { stdio: "inherit" });
}

for (const [name, w, h] of [["audit-landscape", 1920, 1080], ["audit-portrait", 1080, 1920]]) {
  const dir = join(PROJECTS, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), sceneHtml({ w, h, vertical: h > w }));
  makeMedia(dir, w, h);
  console.log(`fixture ready: ${name} (${w}x${h})`);
}
