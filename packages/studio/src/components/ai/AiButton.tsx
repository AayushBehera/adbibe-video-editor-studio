import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../ui/cn";
import { aiFocus } from "./aiChrome";

export type AiButtonVariant = "primary" | "secondary" | "ghost";

const variants: Record<AiButtonVariant, string> = {
  primary:
    "border-dawn/70 bg-dawn text-dawn-ink enabled:hover:bg-dawn-press enabled:active:bg-dawn-press",
  secondary:
    "border-glass-border bg-glass-soft text-ice enabled:hover:border-glass-border-strong enabled:hover:bg-alpine-raised/70",
  ghost:
    "border-transparent bg-transparent text-mist enabled:hover:bg-glass-soft enabled:hover:text-ice",
};

interface AiButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AiButtonVariant;
}

/**
 * The studio's button: the app's control height and radius, wearing the alpine
 * palette instead of the editor's theme-dependent surfaces (the studio is dark
 * in both themes).
 */
export const AiButton = forwardRef<HTMLButtonElement, AiButtonProps>(
  ({ variant = "secondary", className, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex h-ctl shrink-0 items-center justify-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium whitespace-nowrap",
        "transition-[background-color,border-color,color] duration-press",
        "disabled:cursor-not-allowed disabled:opacity-45",
        aiFocus,
        variants[variant],
        className,
      )}
      {...props}
    />
  ),
);
AiButton.displayName = "AiButton";
