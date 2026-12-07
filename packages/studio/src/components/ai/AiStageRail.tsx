import { Check } from "@phosphor-icons/react";
import { cn } from "../ui/cn";
import { AI_STAGES, type AiStageId } from "./aiStudioModel";

interface AiStageRailProps {
  active: AiStageId;
  completed: Record<AiStageId, boolean>;
  onSelect: (stage: AiStageId) => void;
}

/**
 * The production rail: four real stages, each marked done only when the thing it
 * stands for exists. It is navigation, not a progress animation - a stage never
 * fills in because time passed.
 */
export function AiStageRail({ active, completed, onSelect }: AiStageRailProps) {
  return (
    <ol
      aria-label="Production stages"
      className="flex items-stretch overflow-x-auto rounded-lg border border-glass-border bg-glass p-1 backdrop-blur-xl"
    >
      {AI_STAGES.map((stage, index) => {
        const isActive = stage.id === active;
        const isDone = completed[stage.id];
        return (
          <li key={stage.id} className="flex min-w-[132px] flex-1 items-center">
            <button
              type="button"
              onClick={() => onSelect(stage.id)}
              aria-current={isActive ? "step" : undefined}
              className={cn(
                "group flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors duration-hover",
                "outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-dawn",
                isActive ? "bg-glass-soft" : "hover:bg-glass-soft",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-sm border font-mono text-[10px] tabular-nums transition-colors",
                  isDone
                    ? "border-dawn/40 bg-dawn/15 text-dawn"
                    : isActive
                      ? "border-dawn/60 text-dawn"
                      : "border-glass-border text-mist-dim",
                )}
              >
                {isDone ? <Check size={11} weight="bold" /> : String(index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    "block truncate text-[12px] font-medium",
                    isActive ? "text-ice" : "text-mist",
                  )}
                >
                  {stage.label}
                </span>
                <span className="block truncate text-[10px] text-mist-dim">{stage.hint}</span>
              </span>
            </button>
            {index < AI_STAGES.length - 1 ? (
              <span aria-hidden="true" className="mx-0.5 h-px w-3 shrink-0 bg-glass-border" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
