import { useState } from "react";
import { ArrowRight, Copy, Check } from "@phosphor-icons/react";
import { cn } from "../ui/cn";
import { AiButton } from "./AiButton";
import { aiBody, aiHint, aiInput, aiLabel } from "./aiChrome";
import { buildDirectorPrompt, PLATFORM_OPTIONS, type AiAsset, type AiBrief } from "./aiStudioModel";

interface AiBriefStageProps {
  brief: AiBrief;
  assets: readonly AiAsset[];
  onChange: (patch: Partial<AiBrief>) => void;
  onContinue: () => void;
}

/**
 * The creative brief: the words the Director will actually receive. Every field
 * feeds the same message, and the draft survives a reload within the session.
 */
export function AiBriefStage({ brief, assets, onChange, onContinue }: AiBriefStageProps) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const ready = brief.prompt.trim().length > 0;

  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(buildDirectorPrompt(brief, assets));
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 1800);
    } catch {
      setCopyState("failed");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="ai-brief-prompt" className={aiLabel}>
          Creative brief
        </label>
        <textarea
          id="ai-brief-prompt"
          value={brief.prompt}
          onChange={(event) => onChange({ prompt: event.target.value })}
          rows={5}
          placeholder="A 15-second launch teaser for a hiking app: sunrise on the ridge, product UI at the summit, warm and cinematic, ending on the tagline."
          className={cn(aiInput, "mt-1.5 resize-y py-2 leading-5")}
        />
        <p className={cn(aiHint, "mt-1.5")}>
          Say what the video is, who it is for and how it should feel. The Director reads this
          verbatim.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="ai-brief-platform" className={aiLabel}>
            Target format
          </label>
          <select
            id="ai-brief-platform"
            value={brief.platform}
            onChange={(event) => onChange({ platform: event.target.value })}
            className={cn(aiInput, "mt-1.5 h-ctl appearance-none py-0")}
          >
            {PLATFORM_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-alpine">
                {option.label} · {option.ratio}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ai-brief-duration" className={aiLabel}>
            Target length (seconds)
          </label>
          <input
            id="ai-brief-duration"
            type="number"
            min={1}
            max={600}
            value={brief.duration}
            onChange={(event) => onChange({ duration: event.target.value })}
            className={cn(aiInput, "mt-1.5 h-ctl py-0")}
          />
        </div>
        <div>
          <label htmlFor="ai-brief-tone" className={aiLabel}>
            Tone
          </label>
          <input
            id="ai-brief-tone"
            value={brief.tone}
            onChange={(event) => onChange({ tone: event.target.value })}
            placeholder="Warm, punchy, cinematic"
            className={cn(aiInput, "mt-1.5 h-ctl py-0")}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ai-brief-notes" className={aiLabel}>
            Additional instructions
          </label>
          <textarea
            id="ai-brief-notes"
            value={brief.notes}
            onChange={(event) => onChange({ notes: event.target.value })}
            rows={2}
            placeholder="Keep the logo off the first frame. Use the second clip for the ending."
            className={cn(aiInput, "mt-1.5 resize-y py-2 leading-5")}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-glass-border pt-3">
        <div className="flex items-center gap-2">
          <AiButton variant="ghost" onClick={() => void copyBrief()}>
            {copyState === "copied" ? <Check size={13} /> : <Copy size={13} />}
            {copyState === "copied" ? "Copied" : "Copy brief"}
          </AiButton>
          {copyState === "failed" ? (
            <span className="text-[11px] text-error">Clipboard is unavailable here.</span>
          ) : (
            <span className={aiBody}>Draft kept for this session</span>
          )}
        </div>
        <AiButton variant="primary" onClick={onContinue} disabled={!ready}>
          Continue
          <ArrowRight size={13} />
        </AiButton>
      </div>
    </div>
  );
}
