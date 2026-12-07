import { describe, expect, it } from "vitest";
import { Hono } from "hono";
import { createWebAuthMiddleware } from "./webAuth.js";

function app(env: NodeJS.ProcessEnv) {
  const instance = new Hono();
  instance.use("*", createWebAuthMiddleware(env));
  instance.get("/api/health/live", (context) => context.json({ status: "PASS" }));
  instance.get("/api/health", (context) => context.json({ status: "PASS" }));
  instance.get("/", (context) => context.text("Adbibe Studio"));
  return instance;
}

const env = {
  ADBIBE_WEB_AUTH_REQUIRED: "1",
  ADBIBE_WEB_USERNAME: "studio",
  ADBIBE_WEB_PASSWORD: "a-long-ci-password-123",
};

function basic(username: string, password: string): string {
  const token = Buffer.from(`${username}:${password}`, "utf8").toString("base64");
  return `Basic ${token}`;
}

describe("createWebAuthMiddleware", () => {
  it("leaves desktop/local mode unchanged when authentication is not required", async () => {
    const response = await app({}).request("http://localhost/");
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("Adbibe Studio");
  });

  it("fails closed when required credentials are missing or weak", () => {
    expect(() => app({ ADBIBE_WEB_AUTH_REQUIRED: "1" })).toThrow(/ADBIBE_WEB_USERNAME/);
    expect(() => app({ ...env, ADBIBE_WEB_PASSWORD: "short" })).toThrow(/at least 16 characters/);
    expect(() => app({ ...env, ADBIBE_WEB_USERNAME: "bad:user" })).toThrow(/must not contain a colon/);
  });

  it("challenges unauthenticated requests to the UI and API", async () => {
    const instance = app(env);
    for (const path of ["/", "/api/health"]) {
      const response = await instance.request(`http://localhost${path}`);
      expect(response.status).toBe(401);
      expect(response.headers.get("www-authenticate")).toContain("Basic realm=");
      expect(response.headers.get("cache-control")).toBe("no-store");
    }
  });

  it("accepts configured credentials", async () => {
    const response = await app(env).request("http://localhost/", {
      headers: { authorization: basic(env.ADBIBE_WEB_USERNAME, env.ADBIBE_WEB_PASSWORD) },
    });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("Adbibe Studio");
  });

  it("rejects wrong credentials and malformed base64", async () => {
    const instance = app(env);
    const wrong = await instance.request("http://localhost/", {
      headers: { authorization: basic("studio", "wrong-password-value") },
    });
    const malformed = await instance.request("http://localhost/", {
      headers: { authorization: "Basic !!!not-base64!!!" },
    });
    expect(wrong.status).toBe(401);
    expect(malformed.status).toBe(401);
  });

  it("keeps only liveness available to container schedulers", async () => {
    const response = await app(env).request("http://localhost/api/health/live");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "PASS" });
  });
});
