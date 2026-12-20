"use client";

import { useState } from "react";
import type { TreeNode } from "./fileTree";

export interface FileExplorerProps {
  tree: TreeNode[];
  selectedPath: string | null;
  onSelect: (path: string) => void;
}

/** A VS Code-style file tree for a dark background. Folders open and close; the selected file is highlighted. */
export function FileExplorer({ tree, selectedPath, onSelect }: FileExplorerProps) {
  return (
    <nav aria-label="Generated files" className="text-sm text-zinc-300">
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
          className="flex w-full items-center gap-1 rounded py-0.5 pr-2 text-left transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          <span aria-hidden="true" className="w-3 text-zinc-500">{open ? "▾" : "▸"}</span>
          <span className="truncate font-medium text-zinc-200">{node.name}</span>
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
          "flex w-full items-center gap-1 rounded py-0.5 pr-2 text-left font-mono text-xs transition-colors focus-visible:outline-2 focus-visible:outline-blue-500",
          selected ? "bg-blue-600/30 text-white" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200",
        ].join(" ")}
      >
        <span aria-hidden="true" className="w-3" />
        <span className="truncate">{node.name}</span>
      </button>
    </li>
  );
}
