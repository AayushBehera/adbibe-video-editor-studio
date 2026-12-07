import { useCallback, useEffect, useState } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import mountain from "../assets/ascii-mountain.png";
import type { ToastAction } from "../utils/studioHelpers";
import { StudioToast } from "./StudioToast";
import { cn } from "./ui/cn";
import { AiBriefStage } from "./ai/AiBriefStage";
import { AiButton } from "./ai/AiButton";
import { AiDeliverStage, type AiRenderQueue } from "./ai/AiDeliverStage";
import { AiDirectorProvider, AiDirectorRail, useDirector } from "./ai/AiDirectorRail";
import { AiDirectorStage } from "./ai/AiDirectorStage";
import { AiMediaStage } from "./ai/AiMediaStage";
import { AiStageRail } from "./ai/AiStageRail";
import { AiStudioHeader } from "./ai/AiStudioHeader";
import { aiBody, aiHint, aiPanel, aiTitle } from "./ai/aiChrome";
import {
  AI_STAGES,
  assetKind,
  briefIsReady,
  EMPTY_BRIEF,
  readBrief,
  stageCompletion,
  writeBrief,
  type AiAsset,
  type AiBrief,
  type AiStageId,
} from "./ai/aiStudioModel";

interface ToastLike {
  id: number;
  message: string;
  tone?: "error" | "info";
  leaving?: boolean;
  action?: ToastAction;
}

export interface AIVideoWorkspaceProps {
  projectId?: string | null;
  onSwitchToAdvancedEditor?: () => void;
  /** Opens the desktop Projects page; absent outside the Adbibe shell. */
  onOpenProjects?: (() => void) | null;
  /** The real project upload used by the editor's media library. */
  uploadProjectFiles?: (files: Iterable<File>, dir?: string) => Promise<string[]>;
  /** Whether the project already has media, so the Director knows before anything is imported here. */
  projectHasMedia?: () => boolean;
  /** The project's real render queue, as the editor sees it. */
  renderQueue?: AiRenderQueue | null;
  /** Called after a Director turn: files and renders may have changed. */
  onTurnEnded?: () => void;
  toasts?: readonly ToastLike[];
  dismissToast?: (id: number) => void;
}

const STAGE_COPY: Record<AiStageId, { title: string; detail: string }> = {
  media: {
    title: "Media",
    detail: "Bring in the footage this production works from.",
  },
  brief: {
    title: "Creative brief",
    detail: "The direction the Director will follow.",
  },
  director: {
    title: "Director",
    detail: "Hand the brief to the project's AI agent.",
  },
  deliver: {
    title: "Deliver",
    detail: "The project's real renders, ready to review.",
  },
};

/** The stage rail, inside the Director context so its checkmarks read the real agent state. */
function WorkspaceStages({
  active,
  onSelect,
  mediaCount,
  briefReady,
  renderCount,
}: {
  active: AiStageId;
  onSelect: (stage: AiStageId) => void;
  mediaCount: number;
  briefReady: boolean;
  renderCount: number;
}) {
  const director = useDirector();
  const completed = stageCompletion({
    mediaCount,
    briefReady,
    directorReady: director?.availability === "ready",
    renderCount,
  });
  return <AiStageRail active={active} completed={completed} onSelect={onSelect} />;
}

function readSessionBrief(): AiBrief {
  try {
    return readBrief(window.sessionStorage);
  } catch {
    return EMPTY_BRIEF;
  }
}

/**
 * AI Video Studio: the primary Adbibe experience. It is a real workspace over
 * the mountain artwork - media imports into the open project, the brief is the
 * message the Director receives, and the rail is the project's own agent chat.
 * There is no simulated analysis, plan or production: those states come from
 * the Director and the render queue or they are not shown.
 */
export function AIVideoWorkspace({
  projectId = null,
  onSwitchToAdvancedEditor,
  onOpenProjects = null,
  uploadProjectFiles,
  projectHasMedia,
  renderQueue = null,
  onTurnEnded,
  toasts = [],
  dismissToast,
}: AIVideoWorkspaceProps) {
  const [assets, setAssets] = useState<AiAsset[]>([]);
  const [brief, setBrief] = useState<AiBrief>(readSessionBrief);
  const [stage, setStage] = useState<AiStageId>("media");
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    try {
      writeBrief(window.sessionStorage, brief);
    } catch {
      // Storage is optional: the brief still lives in this session's state.
    }
  }, [brief]);

  const handleFiles = useCallback(
    async (files: File[]) => {
      if (!projectId || !uploadProjectFiles) return;
      const entries: AiAsset[] = files.map((file, index) => ({
        id: `${Date.now()}-${index}-${file.name}`,
        file,
        name: file.name,
        kind: assetKind(file),
        size: file.size,
        status: "uploading",
      }));
      setAssets((previous) => [...previous, ...entries]);
      for (const entry of entries) {
        try {
          const paths = await uploadProjectFiles([entry.file]);
          const path = paths[0];
          setAssets((previous) =>
            previous.map((asset) =>
              asset.id === entry.id
                ? {
                    ...asset,
                    status: path ? "ready" : "error",
                    path,
                    error: path ? undefined : "The server did not accept this file.",
                  }
                : asset,
            ),
          );
        } catch (error) {
          setAssets((previous) =>
            previous.map((asset) =>
              asset.id === entry.id
                ? {
                    ...asset,
                    status: "error",
                    error: error instanceof Error ? error.message : "Upload failed.",
                  }
                : asset,
            ),
          );
        }
      }
    },
    [projectId, uploadProjectFiles],
  );

  const readyMedia = assets.filter((asset) => asset.status === "ready").length;
  const renderCount = renderQueue?.jobs.length ?? 0;

  const stageCopy = STAGE_COPY[stage];
  const stageIndex = AI_STAGES.findIndex((entry) => entry.id === stage);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-alpine text-ice">
      <img
        src={mountain}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-alpine/55 via-alpine/80 to-alpine/95"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-alpine/70 to-transparent"
      />

      <AiStudioHeader
        projectId={projectId}
        onSwitchToAdvancedEditor={onSwitchToAdvancedEditor}
        onOpenProjects={onOpenProjects}
      />

      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto">
        <div className="px-5 py-5 lg:px-8 lg:py-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] tracking-[0.22em] text-dawn uppercase">
                AI Production Workspace
              </p>
              <h1 className="mt-2 text-[26px] leading-8 font-semibold tracking-[-0.02em] text-ice">
                AI Video Studio
              </h1>
              <p className="mt-1 max-w-[68ch] text-[13px] leading-5 text-mist">
                Import your footage, describe the edit, and let the Director plan it. Review the
                plan, approve it, and take over in the Advanced Editor whenever you want.
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-mist-dim uppercase">
              <span aria-hidden="true" className="h-px w-6 bg-glass-border" />
              {projectId ?? "No project open"}
            </div>
          </div>

          <AiDirectorProvider
            projectId={projectId}
            hasMedia={readyMedia > 0 || (projectHasMedia?.() ?? false)}
            onTurnEnded={onTurnEnded}
          >
            <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
              <div className="min-w-0">
                <WorkspaceStages
                  active={stage}
                  onSelect={setStage}
                  mediaCount={readyMedia}
                  briefReady={briefIsReady(brief)}
                  renderCount={renderCount}
                />

                <section className={cn(aiPanel, "mt-4")} aria-labelledby="ai-stage-title">
                  <div className="flex items-start justify-between gap-4 border-b border-glass-border px-5 py-3.5">
                    <div>
                      <h2 id="ai-stage-title" className={aiTitle}>
                        {stageCopy.title}
                      </h2>
                      <p className={aiHint}>{stageCopy.detail}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-mist-dim">
                      {String(stageIndex + 1).padStart(2, "0")} /{" "}
                      {String(AI_STAGES.length).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="px-5 py-4">
                    {stage === "media" ? (
                      <>
                        <AiMediaStage
                          projectId={projectId}
                          assets={assets}
                          dragActive={dragActive}
                          onDragActive={setDragActive}
                          onFiles={(files) => void handleFiles(files)}
                          onRemove={(id) =>
                            setAssets((previous) => previous.filter((asset) => asset.id !== id))
                          }
                          onSwitchToAdvancedEditor={onSwitchToAdvancedEditor}
                          onOpenProjects={onOpenProjects}
                        />
                        {projectId ? (
                          <div className="mt-4 flex items-center justify-between gap-3 border-t border-glass-border pt-3">
                            <p className={aiHint}>
                              {readyMedia > 0
                                ? `${readyMedia} file${readyMedia === 1 ? "" : "s"} imported.`
                                : "Import at least one file to continue."}
                            </p>
                            <AiButton
                              variant="primary"
                              disabled={readyMedia === 0}
                              onClick={() => setStage("brief")}
                            >
                              Continue
                              <ArrowRight size={13} />
                            </AiButton>
                          </div>
                        ) : null}
                      </>
                    ) : null}

                    {stage === "brief" ? (
                      <AiBriefStage
                        brief={brief}
                        assets={assets}
                        onChange={(patch) => setBrief((previous) => ({ ...previous, ...patch }))}
                        onContinue={() => setStage("director")}
                      />
                    ) : null}

                    {stage === "director" ? (
                      <AiDirectorStage
                        projectId={projectId}
                        brief={brief}
                        assets={assets}
                        onSwitchToAdvancedEditor={onSwitchToAdvancedEditor}
                      />
                    ) : null}

                    {stage === "deliver" ? (
                      <AiDeliverStage
                        projectId={projectId}
                        renderQueue={renderQueue}
                        onSwitchToAdvancedEditor={onSwitchToAdvancedEditor}
                      />
                    ) : null}
                  </div>
                </section>

                <p className={cn(aiBody, "mt-3 max-w-none text-[11px] text-mist-dim")}>
                  The AI Studio and the Advanced Editor share one project: media imported here is in
                  the same media library, the Director is the same agent, and a render started in
                  the editor shows up on this page.
                </p>
              </div>

              <div className="min-h-[420px] lg:sticky lg:top-0 lg:h-[calc(100dvh-52px-48px)]">
                <AiDirectorRail onSwitchToAdvancedEditor={onSwitchToAdvancedEditor} />
              </div>
            </div>
          </AiDirectorProvider>
        </div>
      </div>

      {toasts.length > 0 && dismissToast ? (
        <div className="absolute right-5 bottom-5 z-30 flex flex-col items-end gap-2">
          {toasts.map((toast) => (
            <StudioToast
              key={toast.id}
              message={toast.message}
              tone={toast.tone}
              action={toast.action}
              leaving={toast.leaving}
              onDismiss={() => dismissToast(toast.id)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
