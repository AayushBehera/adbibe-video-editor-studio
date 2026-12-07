import { useState } from "react";
import { ArrowRight, ChatCircleDots, Sparkle } from "@phosphor-icons/react";
import { cn } from "../ui/cn";
import { AiButton } from "./AiButton";
import { aiBody, aiHint, aiTitle } from "./aiChrome";
import { useDirector } from "./AiDirectorRail";
import {
  briefIsReady,
  buildDirectorPrompt,
  formatDuration,
  PLATFORM_OPTIONS,
  type AiAsset,
  type AiBrief,
} from "./aiStudioModel";

interface AiDirectorStageProps {
  projectId: string | null;
  brief: AiBrief;
  assets: readonly AiAsset[];
  onSwitchToAdvancedEditor?: () => void;
}

const WORKFLOW = [
  ["Analyse", "The Director reads the imported media and the brief."],
  ["Plan", "It proposes an edit: scenes, order, captions, pacing."],
  ["Review", "You approve the plan, or ask for changes, in the chat."],
  ["Produce", "The approved plan is built into the project's timeline."],
  ["Export", "Preview and render from the Advanced Editor when it is right."],
] as const;

/**
 * The Director stage on the workspace side: what the brief will say, a real
 * action that puts it in the chat composer, and the production workflow as
 * guidance (never as simulated progress).
 */
export function AiDirectorStage({
  projectId,
  brief,
  assets,
  onSwitchToAdvancedEditor,
}: AiDirectorStageProps) {
  const director = useDirector();
  const [addedPrompt, setAddedPrompt] = useState<string | null>(null);
  const ready = briefIsReady(brief);
  const platform = PLATFORM_OPTIONS.find((option) => option.value === brief.platform);
  const readyMedia = assets.filter((asset) => asset.status === "ready");
  const directorPrompt = buildDirectorPrompt(brief, assets);
  const added = addedPrompt === directorPrompt;
  const canSend = ready && director?.availability === "ready";

  if (!projectId || !director?.store) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-md border border-dashed border-glass-border-strong bg-alpine/30 px-5 py-7">
        <span className="flex size-9 items-center justify-center rounded-md border border-glass-border bg-glass-soft text-mist">
          <ChatCircleDots size={16} aria-hidden />
        </span>
        <div>
          <p className={aiTitle}>The Director needs an open project</p>
          <p className={cn(aiBody, "mt-1 max-w-[56ch]")}>
            With a project open, this stage hands your brief to the same AI agent the Advanced
            Editor uses, and the production chat sits in the rail beside it.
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

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-glass-border bg-alpine/25 p-3">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className={aiTitle}>Brief for the Director</h3>
          <span className="font-mono text-[10px] text-mist-dim">
            {readyMedia.length} media · {platform?.ratio ?? "auto"} ·{" "}
            {formatDuration(brief.duration)}
          </span>
        </div>
        <p className={cn(aiBody, "mt-1.5 whitespace-pre-wrap")}>
          {ready ? brief.prompt.trim() : "Write the creative brief first."}
        </p>
        {brief.notes.trim() ? (
          <p className={cn(aiHint, "mt-1.5 whitespace-pre-wrap")}>{brief.notes.trim()}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <AiButton
          variant="primary"
          disabled={!canSend}
          onClick={() => {
            director.addToDraft(directorPrompt);
            setAddedPrompt(directorPrompt);
          }}
        >
          <Sparkle size={13} weight="fill" />
          Add brief to Director
        </AiButton>
        {added ? (
          <span role="status" className="text-[11px] text-dawn">
            Brief added to the composer - review it and send.
          </span>
        ) : director.availability === "ready" ? (
          <span className={aiHint}>The Director waits for you to send it.</span>
        ) : director.availability === "loading" ? (
          <span className={aiHint}>Connecting to the Director…</span>
        ) : (
          <span className={aiHint}>The Director is unavailable right now.</span>
        )}
      </div>

      <div className="border-t border-glass-border pt-3">
        <h3 className={cn(aiTitle, "mb-2")}>How the Director works</h3>
        <ol className="space-y-1.5">
          {WORKFLOW.map(([label, detail], index) => (
            <li key={label} className="flex gap-2.5">
              <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border border-glass-border font-mono text-[9px] text-mist-dim">
                {index + 1}
              </span>
              <p className={aiBody}>
                <span className="font-medium text-ice">{label}.</span> {detail}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {onSwitchToAdvancedEditor ? (
        <div className="flex items-center justify-between gap-3 border-t border-glass-border pt-3">
          <p className={aiHint}>Prefer to cut it yourself? The full editor is one click away.</p>
          <AiButton variant="ghost" onClick={onSwitchToAdvancedEditor}>
            Advanced Editor
            <ArrowRight size={12} />
          </AiButton>
        </div>
      ) : null}
    </div>
  );
}
