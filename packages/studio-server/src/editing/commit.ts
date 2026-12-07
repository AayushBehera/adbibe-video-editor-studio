import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { replaceFileAtomically } from "../helpers/atomicFile.js";
import { snapshotBeforeWrite } from "../helpers/backupJournal.js";
import { pinWithinProject, resolveWithinProject } from "../helpers/safePath.js";
import { EditFailure } from "./errors.js";

/**
 * One file a batch writes. `expected` is the bytes the batch observed (null = file did not exist).
 * A mismatch is a concurrent write and refuses the commit (D3).
 */
export interface PendingWrite {
  path: string;
  content: string;
  expected: string | null;
}

const COMMIT_JOURNAL = ".hyperframes/edit-commit.json";

interface CommitJournalEntry {
  path: string;
  previous: string | null;
  mode: number;
}

function journalPath(projectDir: string): string | null {
  return resolveWithinProject(projectDir, COMMIT_JOURNAL);
}

function writeJournal(projectDir: string, entries: CommitJournalEntry[]): void {
  const abs = pinWithinProject(projectDir, COMMIT_JOURNAL);
  if (!abs) return;
  mkdirSync(dirname(abs), { recursive: true });
  replaceFileAtomically(abs, `${JSON.stringify({ schema: 1, files: entries })}\n`, 0o644);
}

function clearJournal(projectDir: string): void {
  const abs = journalPath(projectDir);
  if (!abs || !existsSync(abs)) return;
  try {
    rmSync(abs, { force: true });
  } catch {
    /* stale journal is recovered on next commit */
  }
}

function recoverInterruptedCommit(projectDir: string): void {
  const abs = journalPath(projectDir);
  if (!abs || !existsSync(abs)) return;
  try {
    const raw = JSON.parse(readFileSync(abs, "utf-8")) as { files?: CommitJournalEntry[] };
    for (const entry of raw.files ?? []) {
      const fileAbs = resolveWithinProject(projectDir, entry.path);
      if (!fileAbs) continue;
      if (entry.previous === null) rmSync(fileAbs, { force: true });
      else replaceFileAtomically(fileAbs, entry.previous, entry.mode ?? 0o644);
    }
  } catch {
    // If recovery itself fails, leave the journal for manual/next recovery attempt.
    return;
  }
  clearJournal(projectDir);
}

export function conflict(path: string): EditFailure {
  return new EditFailure(
    "conflict",
    `${path} changed while the edits were being applied; read the timeline again`,
  );
}

interface Resolved extends PendingWrite {
  abs: string;
  /** What the file holds right now; null when it does not exist yet. */
  previous: string | null;
  mode: number;
}

/**
 * The batch's single commit point. Every file is resolved, checked against the content the batch was built from and
 * backed up before the first byte is written; a write that still fails (disk full, permissions) puts back the files
 * already replaced, so the batch lands as a whole or not at all. Nothing is recorded as a Studio write, so Studio
 * sees an outside edit (and reloads) and the project history attributes it to whichever window is open.
 */
export function commitWrites(projectDir: string, writes: readonly PendingWrite[]): void {
  recoverInterruptedCommit(projectDir);
  const resolved: Resolved[] = writes.map((write) => {
    const abs = pinWithinProject(projectDir, write.path);
    if (!abs) throw new EditFailure("invalid_request", `${write.path} is outside the project`);
    const exists = existsSync(abs);
    const previous = exists ? readFileSync(abs, "utf-8") : null;
    // D3: compare against the bytes the batch observed (null = expected missing).
    if (previous !== write.expected) throw conflict(write.path);
    return { ...write, abs, previous, mode: exists ? statSync(abs).mode : 0o644 };
  });
  for (const file of resolved) {
    if (file.previous === null) continue;
    const backup = snapshotBeforeWrite(projectDir, file.abs);
    if (backup.error) throw new Error(`Backup of ${file.path} failed: ${backup.error}`);
  }
  writeJournal(
    projectDir,
    resolved.map((file) => ({ path: file.path, previous: file.previous, mode: file.mode })),
  );
  const written: Resolved[] = [];
  try {
    for (const file of resolved) {
      if (file.previous === null) mkdirSync(dirname(file.abs), { recursive: true });
      replaceFileAtomically(file.abs, file.content, file.mode);
      written.push(file);
    }
  } catch (error) {
    const rollbackErrors: string[] = [];
    for (const file of [...written].reverse()) {
      try {
        if (file.previous === null) rmSync(file.abs, { force: true });
        else replaceFileAtomically(file.abs, file.previous, file.mode);
      } catch (rollbackError) {
        rollbackErrors.push(
          `${file.path}: ${rollbackError instanceof Error ? rollbackError.message : String(rollbackError)}`,
        );
      }
    }
    if (rollbackErrors.length > 0) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Edit commit failed (${detail}) and rollback was incomplete: ${rollbackErrors.join("; ")}`,
      );
    }
    throw error;
  }
  clearJournal(projectDir);
}
