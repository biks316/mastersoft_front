"use client";

import { useState } from "react";
import type { TreeNode } from "./fileTree";

export interface FileExplorerProps {
  tree: TreeNode[];
  selectedPath: string | null;
  onSelect: (path: string) => void;
}

/** A VS Code-style file tree. Folders open and close; the selected file is highlighted. */
export function FileExplorer({ tree, selectedPath, onSelect }: FileExplorerProps) {
  return (
    <nav aria-label="Generated files" className="max-h-[32rem] overflow-auto text-sm">
      <ul role="tree" className="space-y-0.5">
        {tree.map((node) => (
          <TreeItem key={node.path} node={node} depth={0} selectedPath={selectedPath} onSelect={onSelect} />
        ))}
      </ul>
    </nav>
  );
}

function TreeItem({
  node,
  depth,
  selectedPath,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  selectedPath: string | null;
  onSelect: (path: string) => void;
}) {
  const [open, setOpen] = useState(depth < 1);
  const indent = { paddingLeft: `${depth * 12 + 6}px` };

  if (node.kind === "folder") {
    return (
      <li role="none">
        <button
          type="button"
          role="treeitem"
          aria-selected={false}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          style={indent}
          className="flex w-full items-center gap-1 rounded py-1 pr-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <span aria-hidden="true" className="w-3 text-zinc-500">{open ? "▾" : "▸"}</span>
          <span className="truncate font-medium">{node.name}</span>
        </button>
        {open ? (
          <ul role="group" className="space-y-0.5">
            {node.children.map((child) => (
              <TreeItem key={child.path} node={child} depth={depth + 1} selectedPath={selectedPath} onSelect={onSelect} />
            ))}
          </ul>
        ) : null}
      </li>
    );
  }

  const selected = node.path === selectedPath;
  return (
    <li role="none">
      <button
        type="button"
        role="treeitem"
        aria-selected={selected}
        onClick={() => onSelect(node.path)}
        style={indent}
        className={[
          "flex w-full items-center gap-1 rounded py-1 pr-2 text-left font-mono text-xs",
          selected ? "bg-zinc-900 text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800",
        ].join(" ")}
      >
        <span aria-hidden="true" className="w-3" />
        <span className="truncate">{node.name}</span>
      </button>
    </li>
  );
}
