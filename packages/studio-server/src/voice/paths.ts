import { appDataDir } from "../app/dataRoot.js";

/**
 * The global voice directory: provider settings, keys, presets, the audio cache and the pricing override.
 * `$ADBIBE_VOICE_DIR` (legacy alias: `$OPENVIDS_VOICE_DIR`); defaults to the Adbibe data root.
 */
export function voiceDir(): string {
  const override = process.env.ADBIBE_VOICE_DIR?.trim() || process.env.OPENVIDS_VOICE_DIR?.trim();
  return override || appDataDir("voice");
}
