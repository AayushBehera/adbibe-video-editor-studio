import { AdbibeMark, StatusDot } from "../ui";
import { cn } from "../ui/cn";
import { AiButton } from "./AiButton";
import { aiFocus } from "./aiChrome";

interface AiStudioHeaderProps {
  projectId: string | null;
  onSwitchToAdvancedEditor?: () => void;
  /** Opens the desktop Projects page; absent outside the Adbibe shell. */
  onOpenProjects?: (() => void) | null;
}

const navItem =
  "inline-flex h-[26px] items-center rounded-sm px-2.5 text-[11px] font-medium transition-colors duration-hover outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-dawn";

/**
 * The studio's titlebar: brand, the AI Studio / Advanced Editor product switch,
 * and the project this workspace is bound to. It mirrors the editor's 52 px
 * titlebar so moving between the two experiences never shifts the layout.
 */
export function AiStudioHeader({
  projectId,
  onSwitchToAdvancedEditor,
  onOpenProjects,
}: AiStudioHeaderProps) {
  return (
    <header className="relative z-20 flex h-[52px] shrink-0 items-center gap-3 border-b border-glass-border bg-glass-strong px-4 backdrop-blur-xl">
      <div className="flex items-center gap-2">
        <AdbibeMark height={14} className="text-ice/90" />
        <span className="hidden font-mono text-[10px] font-semibold tracking-[0.24em] text-ice uppercase sm:inline">
          Adbibe
        </span>
      </div>
      <span aria-hidden="true" className="h-4 w-px bg-glass-border" />
      <nav
        aria-label="Product"
        className="flex items-center gap-0.5 rounded-md border border-glass-border bg-alpine/40 p-0.5"
      >
        <button type="button" aria-current="page" className={cn(navItem, "bg-glass-soft text-ice")}>
          <span className="sm:hidden">AI Studio</span>
          <span className="hidden sm:inline">AI Video Studio</span>
        </button>
        <button
          type="button"
          onClick={onSwitchToAdvancedEditor}
          disabled={!projectId || !onSwitchToAdvancedEditor}
          title={projectId ? undefined : "Open a project to use the Advanced Editor"}
          className={cn(
            navItem,
            "text-mist hover:bg-glass-soft hover:text-ice disabled:cursor-not-allowed disabled:text-mist-dim disabled:hover:bg-transparent disabled:hover:text-mist-dim",
          )}
        >
          Advanced Editor
        </button>
      </nav>
      <div className="min-w-0 flex-1" />
      {projectId ? (
        <span className="hidden max-w-[260px] items-center gap-2 rounded-md border border-glass-border bg-glass-soft px-2 py-1 sm:flex">
          <StatusDot tone="ok" className="bg-dawn" />
          <span className="truncate font-mono text-[11px] text-mist">{projectId}</span>
        </span>
      ) : onOpenProjects ? (
        <AiButton variant="secondary" onClick={onOpenProjects} className={aiFocus}>
          Projects
        </AiButton>
      ) : null}
    </header>
  );
}
