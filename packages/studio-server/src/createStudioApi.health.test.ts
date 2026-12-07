import { describe, expect, it } from "vitest";
import { Hono } from "hono";
import { createStudioApi } from "./createStudioApi";
import type { StudioApiAdapter } from "./types";

function adapter(): StudioApiAdapter {
  return {
    listProjects: () => [],
    resolveProject: (id: string) => ({ id, dir: process.cwd() }),
    bundle: async () => null,
    lint: async () => ({ findings: [] }),
    runtimeUrl: "/api/runtime.js",
    rendersDir: (project) => `${project.dir}/renders`,
    startRender: () => {
      throw new Error("not used by health routes");
    },
  };
}

describe("studio API health integration", () => {
  it("starts diagnostics automatically and serves all health endpoints under /api", async () => {
    const app = new Hono().route("/api", createStudioApi(adapter()));
    const get = async (path: string, init?: RequestInit) =>
      app.request(`http://localhost/api/health${path}`, init);

    // Startup diagnostics run asynchronously; wait until the first report lands.
    let report = await (await get("")).json();
    for (let attempt = 0; attempt < 50 && report.status === "NOT_TESTED"; attempt++) {
      await new Promise<void>((resolve) => setTimeout(resolve, 10));
      report = await (await get("")).json();
    }

    expect(report.status).not.toBe("NOT_TESTED");
    expect(report.checks.map((check: { id: string }) => check.id)).toEqual(
      expect.arrayContaining(["storage", "ffmpeg", "ffprobe", "chrome", "aiProviders"]),
    );
    expect((await get("/live")).status).toBe(200);
    expect((await get("/dependencies")).status).toBe(200);
    expect((await get("/ai")).status).toBe(200);
    expect((await get("/recheck", { method: "POST" })).status).toBe(200);
  });
});
