// Generates deterministic long-form non-AI fixtures under packages/studio/data/projects/.
// Usage: node scripts/nonai-verify/generate-long-fixtures.mjs [name durationSec width height]
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const PROJECTS = join(ROOT, "packages/studio/data/projects");
const FFMPEG = process.env.HYPERFRAMES_FFMPEG_PATH || "ffmpeg";

const arg = (i, d) => process.argv[i] ?? d;
const name = arg(2, "audit-long-landscape-60s");
const DURATION = Number(arg(3, "60"));
const w = Number(arg(4, "1920"));
const h = Number(arg(5, "1080"));
const vertical = h > w;

function sceneHtml() {
  const panel = vertical
    ? "position:absolute;left:60px;right:60px;top:44%;padding:48px 40px;border-radius:28px;color:#0b1020;"
    : "position:absolute;top:300px;padding:56px 64px;border-radius:28px;color:#0b1020;";
  const titleSize = vertical ? "92px" : "96px";
  // Scenes every 3s so there is motion/text change across the whole duration.
  const sceneCount = Math.ceil(DURATION / 3);
  let panels = "";
  const colors = [
    ["#ffd166", "#ff8c42"],
    ["#7bdff2", "#4f9dde"],
    ["#c3f584", "#57cc99"],
    ["#f4a6d7", "#b388eb"],
  ];
  for (let i = 0; i < sceneCount; i++) {
    const start = i * 3;
    const dur = Math.min(3, DURATION - start);
    const [a, b] = colors[i % colors.length];
    panels += `
      <div id="panel${i}" class="panel" style="background:linear-gradient(135deg,${a},${b});${panel}${i % 2 === 1 && !vertical ? "right:60px;left:auto;" : ""}" data-start="${start}" data-duration="${dur}" data-track-index="2">
        <div class="title">SCENE ${i + 1}</div><div class="sub">t=${start}s / ${DURATION}s ${vertical ? "portrait" : "landscape"}</div>
      </div>`;
  }
  // Animate panels: fade in/out on their window.
  let anim = "";
  for (let i = 0; i < sceneCount; i++) {
    const start = i * 3;
    const dur = Math.min(3, DURATION - start);
    anim += `tl.fromTo('#panel${i}',{opacity:0,y:40},{opacity:1,y:0,duration:0.4,ease:'power2.out'},${start});`;
    if (start + dur < DURATION) anim += `tl.to('#panel${i}',{opacity:0,duration:0.25},${start + dur - 0.25});`;
  }
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${w}, height=${h}" />
    <title>Audit long ${name}</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <style>
      html, body { margin:0; padding:0; width:${w}px; height:${h}px; overflow:hidden; background:#10131c; font-family: Arial, sans-serif; }
      #root { position:relative; width:${w}px; height:${h}px; overflow:hidden; }
      video { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
      .panel { max-width:${vertical ? "none" : "980px"}; box-shadow:0 24px 80px rgba(0,0,0,.45); }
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
      <div class="badge" data-start="0" data-duration="${DURATION}" data-track-index="4">ADBIBE LONG ${DURATION}s</div>
      ${panels}
      <div id="runner" data-start="0" data-duration="${DURATION}" data-track-index="3"></div>
      <script>
        const tl = gsap.timeline({ paused: true });
        ${anim}
        tl.fromTo('#runner',{x:40},{x:${w - 260},duration:${DURATION},ease:'none'},0);
        window.__timelines = window.__timelines || {};
        window.__timelines['main'] = tl;
      </script>
    </div>
  </body>
</html>`;
}

function makeMedia(dir) {
  execFileSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", `testsrc2=size=${w}x${h}:rate=30:duration=${DURATION}`, "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", join(dir, "source.mp4")], { stdio: "inherit" });
  // Tone that changes pitch every 10s (audible, sync-observable over long duration).
  const seg = 10;
  const parts = Math.ceil(DURATION / seg);
  const inputs = [];
  const filters = [];
  const concat = [];
  for (let i = 0; i < parts; i++) {
    const dur = Math.min(seg, DURATION - i * seg);
    inputs.push("-f", "lavfi", "-i", `sine=frequency=${330 + (i % 5) * 55}:sample_rate=48000:duration=${dur}`);
    filters.push(`[${i}:a]volume=0.35[a${i}]`);
    concat.push(`[a${i}]`);
  }
  execFileSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...inputs, "-filter_complex", `${filters.join(";")};${concat.join("")}concat=n=${parts}:v=0:a=1[out]`, "-map", "[out]", "-ac", "2", join(dir, "tone.wav")], { stdio: "inherit" });
}

const dir = join(PROJECTS, name);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "index.html"), sceneHtml());
makeMedia(dir);
console.log(`fixture ready: ${name} (${w}x${h} ${DURATION}s)`);
