import { describe, expect, it } from "vitest";
import { currentContent, dirtyPaths, isDirty, withoutDraft } from "./drafts";

const files = [
  { path: "src/a.ts", content: "a" },
  { path: "src/b.ts", content: "b" },
];

describe("unsaved drafts", () => {
  it("shows the draft over the saved content", () => {
    expect(currentContent(files, { "src/a.ts": "a2" }, "src/a.ts")).toBe("a2");
    expect(currentContent(files, {}, "src/a.ts")).toBe("a");
    expect(currentContent(files, {}, "missing.ts")).toBeNull();
  });

  it("is dirty only while the draft differs from the saved file", () => {
    expect(isDirty(files, { "src/a.ts": "a2" }, "src/a.ts")).toBe(true);
    expect(isDirty(files, { "src/a.ts": "a" }, "src/a.ts")).toBe(false);
    expect(dirtyPaths(files, { "src/a.ts": "a2", "src/b.ts": "b" })).toEqual(["src/a.ts"]);
  });

  it("removes one draft and keeps the others", () => {
    expect(withoutDraft({ "src/a.ts": "a2", "src/b.ts": "b3" }, "src/a.ts")).toEqual({ "src/b.ts": "b3" });
  });
});
