// Unsaved edits to generated files. Drafts are kept per path until they are saved or discarded.
import type { GeneratedFile } from "./model";

/** Edits not yet saved, keyed by file path. */
export type Drafts = Record<string, string>;

/** The text to show for a file: the unsaved draft if there is one, otherwise the saved content. */
export function currentContent(files: GeneratedFile[], drafts: Drafts, path: string): string | null {
  if (path in drafts) return drafts[path] ?? null;
  return files.find((f) => f.path === path)?.content ?? null;
}

/** A draft counts as unsaved only while it differs from the saved file. */
export function isDirty(files: GeneratedFile[], drafts: Drafts, path: string): boolean {
  if (!(path in drafts)) return false;
  return drafts[path] !== files.find((f) => f.path === path)?.content;
}

/** The paths that have unsaved changes. */
export function dirtyPaths(files: GeneratedFile[], drafts: Drafts): string[] {
  return Object.keys(drafts).filter((p) => isDirty(files, drafts, p));
}

/** Returns the drafts without one path. */
export function withoutDraft(drafts: Drafts, path: string): Drafts {
  return Object.fromEntries(Object.entries(drafts).filter(([p]) => p !== path));
}
