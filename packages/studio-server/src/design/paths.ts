import { appDataDir } from "../app/dataRoot.js";

/** The app-wide Adbibe design-system library; the legacy directory remains supported. */
export function designLibraryRoot(): string {
  return (
    process.env.ADBIBE_DESIGN_SYSTEMS_DIR?.trim() ||
    process.env.OPENVIDS_DESIGN_SYSTEMS_DIR?.trim() ||
    appDataDir("design-systems")
  );
}
