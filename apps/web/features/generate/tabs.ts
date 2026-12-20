// Editor tabs: which files are open, and which one is active. Pure functions, so the rules are testable.

export interface EditorTabs {
  open: string[];
  active: string | null;
}

export const NO_TABS: EditorTabs = { open: [], active: null };

/** Opens a file in a tab (or just activates it if it is already open). */
export function openTab(tabs: EditorTabs, path: string): EditorTabs {
  if (tabs.open.includes(path)) return { ...tabs, active: path };
  return { open: [...tabs.open, path], active: path };
}

/** Closes a tab. If it was active, the neighbour to its right (or left) becomes active. */
export function closeTab(tabs: EditorTabs, path: string): EditorTabs {
  const index = tabs.open.indexOf(path);
  if (index < 0) return tabs;
  const open = tabs.open.filter((p) => p !== path);
  if (tabs.active !== path) return { open, active: tabs.active };
  return { open, active: open[index] ?? open[index - 1] ?? null };
}
