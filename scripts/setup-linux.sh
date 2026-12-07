#!/usr/bin/env bash
# Adbibe development dependencies on Linux.
#
# Read-only by default: detects tools and prints install guidance.
#   bash scripts/setup-linux.sh
#
# It never runs sudo, edits shell profiles or installs packages.

set -u

missing=0

check() {
  local id="$1" required="$2" hint="$3"; shift 3
  if command -v "$id" >/dev/null 2>&1; then
    local version
    version="$("$@" 2>&1 | head -n 1)"
    printf 'PASS %-8s %s\n' "$id" "$version"
  elif [ "$required" = "yes" ]; then
    printf 'FAIL %-8s missing - %s\n' "$id" "$hint"
    missing=$((missing + 1))
  else
    printf 'WARN %-8s missing - %s\n' "$id" "$hint"
  fi
}

check bun yes "curl -fsSL https://bun.sh/install | bash" bun --version
check node yes "Install Node.js 22+ (https://nodejs.org or nvm/fnm)" node --version
check ffmpeg yes "sudo apt-get install -y ffmpeg   (or your distro package)" ffmpeg -version
check ffprobe yes "FFprobe ships with FFmpeg" ffprobe -version
check git yes "sudo apt-get install -y git" git --version
check docker no "Docker Engine / Docker Desktop (only for the Docker dev environment)" docker --version
check cargo no "Rust stable via rustup (only for the Tauri desktop build)" cargo --version

# Browser capture: env override, common binaries, then the managed cache.
browser="${HYPERFRAMES_BROWSER_PATH:-${CHROME_PATH:-}}"
if [ -z "$browser" ]; then
  for candidate in chromium chromium-browser google-chrome google-chrome-stable; do
    if command -v "$candidate" >/dev/null 2>&1; then browser="$(command -v "$candidate")"; break; fi
  done
fi
if [ -n "$browser" ] && [ -e "$browser" ]; then
  printf 'PASS %-8s %s\n' browser "$browser"
else
  printf 'WARN %-8s No Chrome/Chromium - install chromium or run "hyperframes browser ensure", then set HYPERFRAMES_BROWSER_PATH\n' browser
fi

echo
if [ "$missing" -gt 0 ]; then
  echo "$missing required tool(s) missing."
  exit 1
fi
echo "All required tools found. Next: bun install && bun run --cwd packages/studio-server typecheck"
