import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { hasLiveRenderOwner } from "../../../producer/src/services/render/directoryOwner.js";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/**
 * Render scratch/staging dirs left behind by a killed/crashed render.
 * Matches producer artifact transaction dirs and frame scratch dirs.
 */
const RESIDUE = [
  new RegExp(`^work-${UUID}-[A-Za-z0-9]{6}$`),
  /^\..+\.hf-transaction-[A-Za-z0-9]{6}$/,
];

/**
 * Removes abandoned render transaction/scratch dirs from a project's renders folder.
 * Active dirs (live owner marker/heartbeat/pid) are preserved. Non-matching dirs/files are never touched.
 * Returns removed directory names.
 */
export function sweepRenderResidue(rendersDir: string, now: number = Date.now()): string[] {
  let entries;
  try {
    entries = readdirSync(rendersDir, { withFileTypes: true });
  } catch {
    return [];
  }
  const removed: string[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !RESIDUE.some((pattern) => pattern.test(entry.name))) continue;
    const directory = join(rendersDir, entry.name);
    if (hasLiveRenderOwner(directory, now)) continue;
    try {
      rmSync(directory, { recursive: true, force: true });
      removed.push(entry.name);
      console.warn(`[render-cleanup] removed abandoned render residue: ${directory}`);
    } catch (error) {
      console.warn(
        `[render-cleanup] failed to remove abandoned render residue ${directory}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  return removed;
}
