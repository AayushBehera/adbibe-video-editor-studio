#!/bin/sh
# Start the embedded Studio server with persistent data and mandatory web auth.
set -eu
ADBIBE_HOME="${ADBIBE_HOME:-/data}"
PROJECT_DIR="${PROJECT_DIR:-/data/projects}"
PORT="${PORT:-4173}"
ADBIBE_WEB_AUTH_REQUIRED="${ADBIBE_WEB_AUTH_REQUIRED:-1}"
HYPERFRAMES_PREVIEW_HOST="${HYPERFRAMES_PREVIEW_HOST:-0.0.0.0}"
HYPERFRAMES_TRUSTED_HOSTS="${HYPERFRAMES_TRUSTED_HOSTS:-localhost,127.0.0.1}"
ADBIBE_AGENT_SETTINGS_DIR="${ADBIBE_AGENT_SETTINGS_DIR:-${OPENVIDS_AGENT_SETTINGS_DIR:-$ADBIBE_HOME/agent}}"
OPENVIDS_AGENT_SETTINGS_DIR="${OPENVIDS_AGENT_SETTINGS_DIR:-$ADBIBE_AGENT_SETTINGS_DIR}"
HOME="${HOME:-$ADBIBE_HOME/home}"

if [ "$ADBIBE_WEB_AUTH_REQUIRED" != "1" ]; then
  echo "Refusing to start the Docker web deployment without ADBIBE_WEB_AUTH_REQUIRED=1." >&2
  exit 1
fi
: "${ADBIBE_WEB_USERNAME:?Set ADBIBE_WEB_USERNAME in the deployment environment}"
: "${ADBIBE_WEB_PASSWORD:?Set ADBIBE_WEB_PASSWORD in the deployment environment}"
if [ "${#ADBIBE_WEB_PASSWORD}" -lt 16 ]; then
  echo "ADBIBE_WEB_PASSWORD must contain at least 16 characters." >&2
  exit 1
fi
case "$ADBIBE_WEB_USERNAME" in
  *:*) echo "ADBIBE_WEB_USERNAME must not contain a colon." >&2; exit 1 ;;
esac
case "$HYPERFRAMES_TRUSTED_HOSTS" in
  *://*|*/*|*'*'*|*:* )
    echo "HYPERFRAMES_TRUSTED_HOSTS must be comma-separated hostnames/IPv4 addresses without schemes, paths, wildcards or ports." >&2
    exit 1
    ;;
esac
export ADBIBE_HOME PROJECT_DIR PORT ADBIBE_WEB_AUTH_REQUIRED
export HYPERFRAMES_PREVIEW_HOST HYPERFRAMES_TRUSTED_HOSTS ADBIBE_AGENT_SETTINGS_DIR OPENVIDS_AGENT_SETTINGS_DIR HOME
mkdir -p "$ADBIBE_HOME" "$PROJECT_DIR" "$ADBIBE_AGENT_SETTINGS_DIR" "$HOME" "${HYPERFRAMES_EXTRACT_CACHE_DIR:-$ADBIBE_HOME/cache/frames}"

# A provider may mount a fresh disk at /data with root ownership. Repair its
# ownership once, then run the long-lived editor and its child processes as bun.
BUN_UID="$(id -u bun)"
if [ "$(stat -c '%u' "$ADBIBE_HOME")" != "$BUN_UID" ]; then
  chown -R bun:bun "$ADBIBE_HOME"
fi

cd "$PROJECT_DIR"
exec gosu bun bun /app/packages/cli/bin/hyperframes.mjs preview --port "$PORT" --no-open --foreground
