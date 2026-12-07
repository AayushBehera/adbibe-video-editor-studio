// @vitest-environment node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { commitWrites } from "./commit.js";
import { createTestProject, type TestProject } from "./testProject.js";

let project: TestProject | undefined;
afterEach(() => {
  project?.cleanup();
  project = undefined;
});

describe("commitWrites", () => {
  it("writes multiple files atomically and clears the commit journal", () => {
    project = createTestProject();
    project.write("a.html", "old-a");
    commitWrites(project.project.dir, [
      { path: "a.html", content: "new-a", expected: "old-a" },
      { path: "compositions/captions.html", content: "cap", expected: null },
    ]);
    expect(readFileSync(join(project.project.dir, "a.html"), "utf-8")).toBe("new-a");
    expect(readFileSync(join(project.project.dir, "compositions/captions.html"), "utf-8")).toBe("cap");
    expect(existsSync(join(project.project.dir, ".hyperframes/edit-commit.json"))).toBe(false);
  });

  it("refuses a concurrent change (D3 conflict check for aux files)", () => {
    project = createTestProject();
    project.write("compositions/captions.html", "original");
    expect(() =>
      commitWrites(project.project.dir, [
        { path: "compositions/captions.html", content: "mine", expected: "stale" },
      ]),
    ).toThrow(/changed while the edits were being applied/);
    expect(readFileSync(join(project.project.dir, "compositions/captions.html"), "utf-8")).toBe("original");
  });

  it("rolls back earlier writes when a later write fails (D2)", () => {
    project = createTestProject();
    project.write("a.html", "old-a");
    // Make the second target a directory so replacing it fails.
    mkdirSync(join(project.project.dir, "b.html"), { recursive: true });
    expect(() =>
      commitWrites(project.project.dir, [
        { path: "a.html", content: "new-a", expected: "old-a" },
        { path: "b.html", content: "new-b", expected: null },
      ]),
    ).toThrow();
    // a.html must be restored (rollback), not left as new-a.
    expect(readFileSync(join(project.project.dir, "a.html"), "utf-8")).toBe("old-a");
    expect(existsSync(join(project.project.dir, ".hyperframes/edit-commit.json"))).toBe(false);
  });

  it("recovers an interrupted commit from its journal before writing", () => {
    project = createTestProject();
    project.write("a.html", "partial-new");
    // Simulate crash after a.html was written but before journal cleared.
    project.write(
      ".hyperframes/edit-commit.json",
      JSON.stringify({ schema: 1, files: [{ path: "a.html", previous: "old-a", mode: 0o644 }] }),
    );
    commitWrites(project.project.dir, [{ path: "b.html", content: "b", expected: null }]);
    expect(readFileSync(join(project.project.dir, "a.html"), "utf-8")).toBe("old-a");
    expect(readFileSync(join(project.project.dir, "b.html"), "utf-8")).toBe("b");
  });
});
