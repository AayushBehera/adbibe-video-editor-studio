import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ChatCircleDots, Sparkle } from "@phosphor-icons/react";
import type { EditorContext } from "@hyperframes/agent-protocol";
import { AgentStoreProvider, useAgentStore, useProjectAgentStore } from "../../agent/agentContext";
import type { EditorContextSource } from "../../agent/editorContext";
import { useComposerRequestBridge, useComposerRequestStore } from "../../agent/composerRequest";
import type { AgentAvailability, AgentStore } from "../../agent/agentStore";
import { AgentChatBody } from "../chat/AgentChatPanel";
import { ChatDropZone } from "../chat/ChatDropZone";
import { StatusDot } from "../ui";
import { AiButton } from "./AiButton";
import { aiBody, aiTitle } from "./aiChrome";

interface DirectorContextValue {
  store: AgentStore | null;
  /** Whether the project's agent can take a turn right now. */
  availability: AgentAvailability;
  /** Queues the brief in the Director's composer; the composer takes focus when it lands. */
  addToDraft: (text: string) => void;
}

const DirectorContext = createContext<DirectorContextValue | null>(null);

export function useDirector(): DirectorContextValue | null {
  return useContext(DirectorContext);
}

interface AiDirectorProviderProps {
  projectId: string | null;
  hasMedia: boolean;
  /** Files and renders may have changed after a turn: refresh the real data. */
  onTurnEnded?: () => void;
  children: ReactNode;
}

/**
 * Gives the studio the same project agent the editor's chat uses. Without a
 * project there is no store and the rail says so; with one the store is the
 * project's own, so a chat started here is the chat the editor shows later.
 */
export function AiDirectorProvider({
  projectId,
  hasMedia,
  onTurnEnded,
  children,
}: AiDirectorProviderProps) {
  if (!projectId) {
    return <DirectorContext.Provider value={null}>{children}</DirectorContext.Provider>;
  }
  return (
    <ProjectDirectorProvider projectId={projectId} hasMedia={hasMedia} onTurnEnded={onTurnEnded}>
      {children}
    </ProjectDirectorProvider>
  );
}

function ProjectDirectorProvider({
  projectId,
  hasMedia,
  onTurnEnded,
  children,
}: {
  projectId: string;
  hasMedia: boolean;
  onTurnEnded?: () => void;
  children: ReactNode;
}) {
  // The studio has no timeline on screen; the project id is the context the
  // Director needs to read and edit the real project files.
  const editorContext = useMemo<EditorContextSource>(
    () => ({
      capture: (): EditorContext => ({
        schemaVersion: 1,
        capturedAt: Date.now(),
        project: { id: projectId },
        activeComposition: null,
        timeline: { duration: 0, elementCount: 0, elements: [] },
        playhead: { time: 0, playing: false },
        selection: { clips: [], assetPath: null, previewElement: null, range: null },
        renderSettings: null,
        storyGraph: null,
      }),
    }),
    [projectId],
  );
  const store = useProjectAgentStore(
    projectId,
    editorContext,
    () => {},
    () => onTurnEnded?.(),
    () => hasMedia,
  );
  useComposerRequestBridge(store);
  const [availability, setAvailability] = useState<AgentAvailability>("loading");
  useEffect(() => {
    if (!store) return;
    const read = () => setAvailability(store.getState().availability);
    read();
    return store.subscribe(read);
  }, [store]);
  const addToDraft = useCallback((text: string) => {
    useComposerRequestStore.getState().ask(text);
  }, []);
  const value = useMemo(
    () => ({ store, availability, addToDraft }),
    [store, availability, addToDraft],
  );
  return <DirectorContext.Provider value={value}>{children}</DirectorContext.Provider>;
}

function DirectorStatus() {
  const availability = useAgentStore((state) => state.availability);
  const running = useAgentStore((state) => state.activeTurn !== null);
  const tone =
    availability === "ready"
      ? running
        ? "running"
        : "ok"
      : availability === "loading"
        ? "idle"
        : "error";
  const label =
    availability === "ready"
      ? running
        ? "Working"
        : "Ready"
      : availability === "loading"
        ? "Connecting"
        : "Unavailable";
  return (
    <span className="flex items-center gap-1.5 text-[10px] text-mist-dim">
      <StatusDot tone={tone} className={tone === "ok" ? "bg-dawn" : undefined} />
      {label}
    </span>
  );
}

interface AiDirectorRailProps {
  onSwitchToAdvancedEditor?: () => void;
}

/**
 * The contextual Director rail: the project's real agent chat when a project is
 * open, an honest gate when it is not. It never shows simulated activity.
 */
export function AiDirectorRail({ onSwitchToAdvancedEditor }: AiDirectorRailProps) {
  const director = useDirector();
  return (
    <aside
      aria-label="Director"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-glass-border bg-glass backdrop-blur-xl"
    >
      {director?.store ? (
        <AgentStoreProvider store={director.store}>
          <div className="flex h-9 shrink-0 items-center gap-2 border-b border-glass-border px-3">
            <span className="flex size-5 items-center justify-center rounded-sm bg-dawn/15 text-dawn">
              <Sparkle size={11} weight="fill" aria-hidden />
            </span>
            <h2 className="text-[12px] font-semibold text-ice">Director</h2>
            <span className="ml-auto">
              <DirectorStatus />
            </span>
          </div>
          <div className="min-h-0 flex-1">
            <ChatDropZone>
              <AgentChatBody />
            </ChatDropZone>
          </div>
        </AgentStoreProvider>
      ) : (
        <div className="flex h-full flex-col items-start justify-center gap-3 px-5 py-6">
          <ChatCircleDots size={18} className="text-mist-dim" aria-hidden />
          <p className={aiTitle}>The Director runs inside a project</p>
          <p className={aiBody}>
            Open a project and the production chat appears here, connected to the same agent and
            project files as the Advanced Editor.
          </p>
          {onSwitchToAdvancedEditor ? (
            <AiButton variant="primary" onClick={onSwitchToAdvancedEditor}>
              Open Advanced Editor
            </AiButton>
          ) : null}
        </div>
      )}
    </aside>
  );
}
