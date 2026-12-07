/**
 * The AI Studio's shared chrome: the glass surface, field recipe and focus ring
 * every part of the studio wears. Values come from the alpine/glass tokens in
 * theme.css, so the studio cannot drift from the rest of the app's scale.
 */

import { cn } from "../ui/cn";

/** The studio's focus ring: dawn on the dark artwork, always visible. */
export const aiFocus =
  "outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dawn";

/** The one workspace surface: a translucent panel over the mountain. */
export const aiPanel = "rounded-lg border border-glass-border bg-glass backdrop-blur-xl";

export const aiLabel = "block text-[10px] font-medium uppercase tracking-[0.16em] text-mist-dim";

export const aiInput = cn(
  "w-full rounded-md border border-glass-border bg-alpine/45 px-2.5 text-[12px] text-ice",
  "placeholder:text-mist-dim transition-colors duration-hover hover:border-glass-border-strong",
  "focus:border-dawn/60 focus:outline-hidden focus:ring-1 focus:ring-dawn/25",
);

export const aiHint = "text-[11px] leading-4 text-mist-dim";
export const aiBody = "text-[12px] leading-5 text-mist";
export const aiTitle = "text-[13px] font-semibold text-ice";
