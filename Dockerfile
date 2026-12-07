# Adbibe Video Editor — complete Studio web runtime.
FROM oven/bun:1.4.5-debian AS build
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile
RUN bun run build

FROM oven/bun:1.4.5-debian AS runtime
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ca-certificates ffmpeg chromium fonts-liberation fonts-noto-color-emoji \
      git cmake build-essential pkg-config lsof unzip libgomp1 python3 python3-venv npm gosu \
 && rm -rf /var/lib/apt/lists/*
COPY --from=build /app /app
WORKDIR /app
RUN chmod +x /app/scripts/docker-entrypoint.sh
ENV NODE_ENV=production \
    HOME=/data/home \
    ADBIBE_HOME=/data \
    ADBIBE_AGENT_SETTINGS_DIR=/data/agent \
    PROJECT_DIR=/data/projects \
    HYPERFRAMES_PREVIEW_HOST=0.0.0.0 \
    HYPERFRAMES_TRUSTED_HOSTS=localhost,127.0.0.1 \
    ADBIBE_WEB_AUTH_REQUIRED=1 \
    CHROME_PATH=/usr/bin/chromium \
    HYPERFRAMES_BROWSER_PATH=/usr/bin/chromium \
    HYPERFRAMES_EXTRACT_CACHE_DIR=/data/cache/frames \
    PORT=4173
RUN mkdir -p /data/home /data/agent /data/projects /data/cache/frames \
 && chown -R bun:bun /data
VOLUME ["/data"]
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD ["bun", "-e", "fetch('http://127.0.0.1:4173/api/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
ENTRYPOINT ["/app/scripts/docker-entrypoint.sh"]
