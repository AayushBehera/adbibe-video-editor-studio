import { timingSafeEqual } from "node:crypto";
import type { MiddlewareHandler } from "hono";

const LIVE_PATH = "/api/health/live";
const CHALLENGE = 'Basic realm="Adbibe Video Editor", charset="UTF-8"';
const MIN_PASSWORD_LENGTH = 16;

function equalSecret(provided: Buffer, expected: Buffer): boolean {
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

function decodeBasicAuthorization(
  value: string | undefined,
): { username: Buffer; password: Buffer } | null {
  if (!value?.startsWith("Basic ")) return null;
  const encoded = value.slice(6).trim();
  if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) return null;

  const decoded = Buffer.from(encoded, "base64");
  if (decoded.toString("base64") !== encoded) return null;
  const separator = decoded.indexOf(0x3a);
  if (separator <= 0) return null;
  return {
    username: decoded.subarray(0, separator),
    password: decoded.subarray(separator + 1),
  };
}

/** Optional for desktop/local preview; mandatory in the Docker web deployment. */
export function createWebAuthMiddleware(
  env: NodeJS.ProcessEnv = process.env,
): MiddlewareHandler {
  if (env.ADBIBE_WEB_AUTH_REQUIRED !== "1") {
    return async (_context, next) => next();
  }

  const expectedUsername = env.ADBIBE_WEB_USERNAME ?? "";
  const expectedPassword = env.ADBIBE_WEB_PASSWORD ?? "";
  if (!expectedUsername || expectedUsername.includes(":")) {
    throw new Error(
      "ADBIBE_WEB_USERNAME is required and must not contain a colon when web authentication is enabled",
    );
  }
  if (expectedPassword.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `ADBIBE_WEB_PASSWORD must contain at least ${MIN_PASSWORD_LENGTH} characters when web authentication is enabled`,
    );
  }

  const username = Buffer.from(expectedUsername, "utf8");
  const password = Buffer.from(expectedPassword, "utf8");

  return async (context, next) => {
    if (context.req.method === "GET" && context.req.path === LIVE_PATH) return next();

    const credentials = decodeBasicAuthorization(context.req.header("authorization"));
    if (
      !credentials ||
      !equalSecret(credentials.username, username) ||
      !equalSecret(credentials.password, password)
    ) {
      return context.text("Unauthorized", 401, {
        "WWW-Authenticate": CHALLENGE,
        "Cache-Control": "no-store",
      });
    }
    return next();
  };
}
