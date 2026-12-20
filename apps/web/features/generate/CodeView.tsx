"use client";

import { useEffect, useState } from "react";
import { languageFor } from "./fileTree";

export interface CodeViewProps {
  path: string;
  content: string;
}

/**
 * Read-only code with syntax highlighting and line numbers. Shiki loads when a file is shown,
 * and the plain text shows until it is ready, so a large file never blocks the page.
 */
export function CodeView({ path, content }: CodeViewProps) {
  // The highlighted HTML is kept with the file it was made for, so a new file shows plain text until ready.
  const [highlighted, setHighlighted] = useState<{ path: string; content: string; html: string } | null>(null);
  const html = highlighted && highlighted.path === path && highlighted.content === content ? highlighted.html : null;
  const lines = content.split("\n").length;

  useEffect(() => {
    let cancelled = false;
    import("shiki")
      .then(({ codeToHtml }) =>
        codeToHtml(content, { lang: languageFor(path), theme: "github-dark" }),
      )
      .then((out) => {
        if (!cancelled) setHighlighted({ path, content, html: out });
      })
      .catch(() => {
        // Plain text stays on screen if the language or highlighter fails.
      });
    return () => {
      cancelled = true;
    };
  }, [path, content]);

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-zinc-800 bg-[#0d1117]">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2 text-xs text-zinc-400">
        <span className="truncate font-mono">{path}</span>
        <span>{lines} lines · read only</span>
      </div>
      <div className="flex max-h-[32rem] overflow-auto font-mono text-xs leading-5">
        <div aria-hidden="true" className="select-none border-r border-zinc-800 px-3 py-3 text-right text-zinc-600">
          {Array.from({ length: lines }, (_, i) => (
            <div key={i + 1}>{i + 1}</div>
          ))}
        </div>
        {html ? (
          <div
            aria-label={`Contents of ${path}`}
            className="px-4 py-3 [&_pre]:m-0 [&_pre]:bg-transparent! [&_pre]:p-0 [&_code]:leading-5"
            // Shiki escapes the source, so the markup only contains highlighting tags.
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <pre aria-label={`Contents of ${path}`} className="m-0 whitespace-pre px-4 py-3 text-zinc-200">
            {content}
          </pre>
        )}
      </div>
    </div>
  );
}
