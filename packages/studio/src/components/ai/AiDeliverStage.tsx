import { ArrowRight, Check, FilmSlate, Warning } from "@phosphor-icons/react";
import { Meter } from "../ui";
import { cn } from "../ui/cn";
import { AiButton } from "./AiButton";
import { aiBody, aiHint, aiTitle } from "./aiChrome";

/** The real render fields the studio shows; the editor owns the rest of the queue UI. */
export interface AiRenderJob {
  id: string;
  filename: string;
  status: string;
  progress: number;
  error?: string | null;
}

export interface AiRenderQueue {
  isRendering: boolean;
  ffmpegMissing: boolean;
  jobs: readonly AiRenderJob[];
}

interface AiDeliverStageProps {
  projectId: string | null;
  renderQueue?: AiRenderQueue | null;
  onSwitchToAdvancedEditor?: () => void;
}

const STATUS_LABEL: Record<string, string> = {
  queued: "Queued",
  rendering: "Rendering",
  complete: "Complete",
  failed: "Failed",
  canceled: "Canceled",
};

function isActive(status: string): boolean {
  return status === "queued" || status === "rendering";
}

/**
 * Delivery: the project's real render queue. Export controls live in the
 * Advanced Editor, so this stage reports and hands over rather than inventing
 * a download button.
 */
export function AiDeliverStage({
  projectId,
  renderQueue,
  onSwitchToAdvancedEditor,
}: AiDeliverStageProps) {
  if (!projectId) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-md border border-dashed border-glass-border-strong bg-alpine/30 px-5 py-7">
        <span className="flex size-9 items-center justify-center rounded-md border border-glass-border bg-glass-soft text-mist">
          <FilmSlate size={16} aria-hidden />
        </span>
        <div>
          <p className={aiTitle}>Renders belong to a project</p>
          <p className={cn(aiBody, "mt-1 max-w-[56ch]")}>
            Open a project to see its renders, preview exports and manage the render queue.
          </p>
        </div>
        {onSwitchToAdvancedEditor ? (
          <AiButton variant="primary" onClick={onSwitchToAdvancedEditor}>
            Open Advanced Editor
          </AiButton>
        ) : null}
      </div>
    );
  }

  const jobs = renderQueue?.jobs ?? [];
  return (
    <div className="space-y-4">
      {renderQueue?.ffmpegMissing ? (
        <div className="flex items-start gap-2.5 rounded-md border border-warning/40 bg-warning-soft px-3 py-2.5">
          <Warning size={14} className="mt-0.5 shrink-0 text-warning" aria-hidden />
          <div>
            <p className="text-[12px] font-medium text-ice">FFmpeg is not available</p>
            <p className={cn(aiHint, "mt-0.5")}>
              Export is blocked on this machine until the encoder is installed. The Advanced
              Editor's render panel explains what is missing.
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex items-baseline justify-between">
        <h3 className={aiTitle}>Renders</h3>
        <span className="font-mono text-[10px] text-mist-dim">
          {renderQueue?.isRendering ? "rendering now" : `${jobs.length} in this session`}
        </span>
      </div>

      {jobs.length === 0 ? (
        <p className={aiHint}>
          No renders yet. Export from the Advanced Editor when the cut is right; finished files
          appear here.
        </p>
      ) : (
        <ul className="divide-y divide-glass-border overflow-hidden rounded-md border border-glass-border">
          {jobs.map((job) => (
            <li key={job.id} className="space-y-1.5 bg-alpine/25 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-[12px] text-ice">{job.filename}</span>
                <span
                  className={cn(
                    "shrink-0 font-mono text-[10px] uppercase tracking-[0.08em]",
                    job.status === "failed"
                      ? "text-error"
                      : job.status === "complete"
                        ? "text-dawn"
                        : "text-mist",
                  )}
                >
                  {STATUS_LABEL[job.status] ?? job.status}
                </span>
                {job.status === "complete" ? (
                  <Check size={12} className="shrink-0 text-dawn" aria-hidden />
                ) : null}
              </div>
              {isActive(job.status) ? (
                <Meter
                  value={job.progress}
                  label={`${job.filename} render progress`}
                  className="bg-alpine-ridge [&>div]:bg-dawn"
                />
              ) : null}
              {job.error ? <p className="text-[10px] text-error">{job.error}</p> : null}
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-glass-border pt-3">
        <p className={aiHint}>Export settings, history and file actions live in the editor.</p>
        {onSwitchToAdvancedEditor ? (
          <AiButton variant="secondary" onClick={onSwitchToAdvancedEditor}>
            Open Advanced Editor
            <ArrowRight size={12} />
          </AiButton>
        ) : null}
      </div>
    </div>
  );
}
