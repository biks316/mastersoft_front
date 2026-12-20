"use client";

import { useEffect, useState } from "react";
import { languageFor } from "./fileTree";

export interface CodeViewProps {
  path: string;
  content: string;
}

/**
 * Read-only code with syntax highlighting and line numbers. Shiki loads when a file is shown,
 * and plain text shows until it is ready, so a large file never blocks the page.
 */
export function CodeView({ path, content }: CodeViewProps) {
  // The highlighted HTML is kept with the file it was made for, so a new file shows plain text until ready.
  const [highlighted, setHighlighted] = useState<{ path: string; content: string; html: string } | null>(null);
  const html = highlighted && highlighted.path === path && highlighted.content === content ? highlighted.html : null;
  const lines = content.split("\n").length;

  useEffect(() => {
    let cancelled = false;
    import("shiki")
      .then(({ codeToHtml }) => codeToHtml(content, { lang: languageFor(path), theme: "github-dark" }))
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
    <div className="flex min-h-full font-mono text-xs leading-5">
      <div aria-hidden="true" className="select-none border-r border-white/10 px-3 py-3 text-right text-zinc-600">
        {Array.from({ length: lines }, (_, i) => (
          <div key={i + 1}>{i + 1}</div>
        ))}
      </div>
      {html ? (
        <div
          aria-label={`Contents of ${path}`}
          className="min-w-0 flex-1 px-4 py-3 [&_pre]:m-0 [&_pre]:bg-transparent! [&_pre]:p-0 [&_code]:leading-5"
          // Shiki escapes the source, so the markup only contains highlighting tags.
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre aria-label={`Contents of ${path}`} className="m-0 min-w-0 flex-1 whitespace-pre px-4 py-3 text-zinc-200">
          {content}
        </pre>
      )}
    </div>
  );
}
