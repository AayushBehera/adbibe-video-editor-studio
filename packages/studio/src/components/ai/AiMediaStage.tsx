import { useRef, type DragEvent } from "react";
import { Check, File, Image, MusicNote, Upload, Video, Warning, X } from "@phosphor-icons/react";
import { Spinner } from "../ui";
import { cn } from "../ui/cn";
import { AiButton } from "./AiButton";
import { aiBody, aiHint, aiTitle } from "./aiChrome";
import { formatBytes, type AiAsset, type AiAssetKind } from "./aiStudioModel";

interface AiMediaStageProps {
  projectId: string | null;
  assets: readonly AiAsset[];
  dragActive: boolean;
  onDragActive: (active: boolean) => void;
  onFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
  onSwitchToAdvancedEditor?: () => void;
  onOpenProjects?: (() => void) | null;
}

function KindIcon({ kind }: { kind: AiAssetKind }) {
  const Icon =
    kind === "video" ? Video : kind === "image" ? Image : kind === "audio" ? MusicNote : File;
  return <Icon size={14} aria-hidden />;
}

const KIND_LABEL: Record<AiAssetKind, string> = {
  video: "Video",
  image: "Image",
  audio: "Audio",
  other: "File",
};

/**
 * Media intake: real files, real uploads into the open project, real per-file
 * status. Without a project it says so and offers the two real ways forward
 * instead of pretending to accept files.
 */
export function AiMediaStage({
  projectId,
  assets,
  dragActive,
  onDragActive,
  onFiles,
  onRemove,
  onSwitchToAdvancedEditor,
  onOpenProjects,
}: AiMediaStageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const ready = assets.filter((asset) => asset.status === "ready").length;

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    onDragActive(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onFiles(files);
  };

  if (!projectId) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-md border border-dashed border-glass-border-strong bg-alpine/30 px-5 py-7">
        <span className="flex size-9 items-center justify-center rounded-md border border-glass-border bg-glass-soft text-mist">
          <Upload size={16} aria-hidden />
        </span>
        <div>
          <p className={aiTitle}>Media is imported into a project</p>
          <p className={cn(aiBody, "mt-1 max-w-[56ch]")}>
            Open a project to bring in video, images and audio. The Advanced Editor has the full
            media library, import queue and project browser.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onSwitchToAdvancedEditor ? (
            <AiButton variant="primary" onClick={onSwitchToAdvancedEditor}>
              Open Advanced Editor
            </AiButton>
          ) : null}
          {onOpenProjects ? (
            <AiButton variant="ghost" onClick={onOpenProjects}>
              Browse projects
            </AiButton>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          onDragActive(true);
        }}
        onDragLeave={() => onDragActive(false)}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-start gap-3 rounded-md border border-dashed px-5 py-6 transition-colors duration-hover",
          dragActive
            ? "border-dawn/70 bg-dawn/5"
            : "border-glass-border-strong bg-alpine/25 hover:bg-glass-soft",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="video/*,image/*,audio/*"
          className="hidden"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            if (files.length > 0) onFiles(files);
            event.target.value = "";
          }}
        />
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-md border border-glass-border bg-glass-soft text-dawn">
            <Upload size={15} aria-hidden />
          </span>
          <div>
            <p className={aiTitle}>Drop media here</p>
            <p className={aiHint}>Video, images and audio import straight into this project.</p>
          </div>
        </div>
        <AiButton variant="secondary" onClick={() => inputRef.current?.click()}>
          Browse files
        </AiButton>
      </div>

      {assets.length === 0 ? (
        <p className={aiHint}>
          No media yet. Import a few clips and the Director can analyse what is actually there.
        </p>
      ) : (
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <h3 className={aiTitle}>Imported media</h3>
            <span className="font-mono text-[10px] text-mist-dim">
              {ready}/{assets.length} ready
            </span>
          </div>
          <ul className="divide-y divide-glass-border overflow-hidden rounded-md border border-glass-border">
            {assets.map((asset) => (
              <li key={asset.id} className="flex items-center gap-3 bg-alpine/25 px-3 py-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-sm border border-glass-border bg-glass-soft text-mist">
                  <KindIcon kind={asset.kind} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] text-ice">{asset.name}</p>
                  <p className="truncate font-mono text-[10px] text-mist-dim">
                    {KIND_LABEL[asset.kind]} · {formatBytes(asset.size)}
                    {asset.path ? ` · ${asset.path}` : ""}
                  </p>
                  {asset.error ? (
                    <p className="mt-0.5 text-[10px] text-error">{asset.error}</p>
                  ) : null}
                </div>
                {asset.status === "uploading" ? (
                  <Spinner
                    size="sm"
                    className="border-dawn/30 border-t-dawn"
                    aria-label="Uploading"
                  />
                ) : asset.status === "ready" ? (
                  <Check size={14} className="shrink-0 text-dawn" aria-label="Imported" />
                ) : (
                  <Warning size={14} className="shrink-0 text-error" aria-label="Import failed" />
                )}
                <button
                  type="button"
                  onClick={() => onRemove(asset.id)}
                  aria-label={`Remove ${asset.name} from this brief`}
                  className="flex size-5 shrink-0 items-center justify-center rounded-sm text-mist-dim transition-colors duration-hover hover:bg-glass-soft hover:text-ice focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-dawn"
                >
                  <X size={11} weight="bold" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <p className={cn(aiHint, "mt-1.5")}>
            Removing a row clears it from this brief only; the imported file stays in the project.
          </p>
        </div>
      )}
    </div>
  );
}
