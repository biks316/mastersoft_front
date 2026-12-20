import { describe, expect, it } from "vitest";
import { buildFileTree, languageFor } from "./fileTree";

describe("buildFileTree", () => {
  it("nests files under folders, folders first, sorted by name", () => {
    const tree = buildFileTree(["README.md", "src/app/page.tsx", "src/index.ts", "infra/stack.ts"]);
    expect(tree.map((n) => n.name)).toEqual(["infra", "src", "README.md"]);
    const src = tree[1];
    expect(src?.kind).toBe("folder");
    if (src?.kind !== "folder") throw new Error("expected folder");
    expect(src.children.map((n) => n.name)).toEqual(["app", "index.ts"]);
    expect(src.children[0]).toMatchObject({ kind: "folder", path: "src/app" });
    expect(src.children[0]?.kind === "folder" && src.children[0].children[0]).toMatchObject({
      kind: "file",
      path: "src/app/page.tsx",
    });
  });
});

describe("languageFor", () => {
  it("maps common extensions and falls back to plaintext", () => {
    expect(languageFor("src/index.ts")).toBe("typescript");
    expect(languageFor("infra/Dockerfile")).toBe("dockerfile");
    expect(languageFor("LICENSE")).toBe("plaintext");
  });
});
