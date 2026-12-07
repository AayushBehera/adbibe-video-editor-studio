import { useSyncExternalStore } from "react";

/**
 * Which of Adbibe's two experiences is on screen. AI Video Studio is the
 * primary experience (the default), the Advanced Editor is the professional
 * workspace. Kept outside React so either side can switch without prop
 * drilling through the editor shell.
 */
export type AppMode = "ai" | "editor";

let mode: AppMode = "ai";
const listeners = new Set<() => void>();

export function getAppMode(): AppMode {
  return mode;
}

export function setAppMode(next: AppMode): void {
  if (next === mode) return;
  mode = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAppMode(): AppMode {
  return useSyncExternalStore(subscribe, getAppMode, getAppMode);
}
