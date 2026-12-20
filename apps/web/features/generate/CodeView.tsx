"use client";

import Editor, { type OnMount } from "@monaco-editor/react";
import { useEffect, useRef } from "react";
import { languageFor } from "./fileTree";

export interface CodeViewProps {
  path: string;
  value: string;
  onChange: (value: string) => void;
  /** Called on Cmd/Ctrl+S inside the editor. */
  onSave: () => void;
}

/**
 * An editable code editor (Monaco, the open-source editor behind VS Code). The editor loads
 * from its CDN when first shown; until then the page shows a plain placeholder.
 */
export function CodeView({ path, value, onChange, onSave }: CodeViewProps) {
  // Monaco keeps the handler it was mounted with, so it reads the latest save through a ref.
  const saveRef = useRef(onSave);
  useEffect(() => {
    saveRef.current = onSave;
  }, [onSave]);

  const handleMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => saveRef.current());
  };

  return (
    <Editor
      // Keyed by path, so each file opens with its own undo history and scroll position.
      key={path}
      path={path}
      language={languageFor(path)}
      value={value}
      theme="vs-dark"
      onChange={(next) => onChange(next ?? "")}
      onMount={handleMount}
      loading={<p className="p-4 font-mono text-xs text-zinc-500">Loading editor…</p>}
      options={{
        minimap: { enabled: false },
        fontSize: 13,
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 2,
        wordWrap: "off",
        renderWhitespace: "selection",
        padding: { top: 12, bottom: 12 },
      }}
      height="100%"
    />
  );
}
