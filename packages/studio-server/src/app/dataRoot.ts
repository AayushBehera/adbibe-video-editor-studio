import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/**
 * Resolve one per-user Adbibe data directory.
 *
 * New installations use ~/.adbibe/<name>. Existing installations continue
 * using the matching ~/.openvids/<name> directory when the Adbibe directory
 * does not exist, preserving credentials and user-created assets.
 *
 * ADBIBE_HOME is the container/server root. OPENVIDS_HOME remains a legacy
 * alias for deployments that already set it.
 */
export function appDataDir(name: string): string {
  const root = process.env.ADBIBE_HOME?.trim() || process.env.OPENVIDS_HOME?.trim();
  if (root) return join(root, name);

  const current = join(homedir(), ".adbibe", name);
  const legacy = join(homedir(), ".openvids", name);
  return !existsSync(current) && existsSync(legacy) ? legacy : current;
}
