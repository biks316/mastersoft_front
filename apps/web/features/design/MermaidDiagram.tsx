"use client";

import { useEffect, useId, useState } from "react";

export interface MermaidDiagramProps {
  /** Mermaid source from the backend. */
  source: string;
}

type RenderResult =
  | { status: "ready"; svg: string }
  | { status: "error"; message: string };

/** The result is kept with the source it was drawn from, so a new source shows as loading. */
interface RenderState {
  source: string;
  result: RenderResult;
}

/**
 * Draws a Mermaid diagram as SVG in the browser. The library loads only when a diagram is shown.
 * If the source does not parse, the source text stays visible with the error, so nothing is lost.
 */
export function MermaidDiagram({ source }: MermaidDiagramProps) {
  const reactId = useId();
  const [state, setState] = useState<RenderState | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { default: mermaid } = await import("mermaid");
        mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });
        // Mermaid ids must be plain identifiers.
        const id = `mmd-${reactId.replace(/[^a-zA-Z0-9]/g, "")}`;
        const { svg } = await mermaid.render(id, source);
        if (!cancelled) setState({ source, result: { status: "ready", svg } });
      } catch (err) {
        if (!cancelled) {
          setState({
            source,
            result: { status: "error", message: err instanceof Error ? err.message : "Could not draw the diagram." },
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [source, reactId]);

  if (!state || state.source !== source) {
    return <div aria-label="Drawing diagram" className="h-40 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />;
  }

  if (state.result.status === "error") {
    return (
      <div className="space-y-2">
        <p role="alert" className="text-xs text-amber-700">
          The diagram could not be drawn ({state.result.message}). The source is shown below.
        </p>
        <pre className="max-h-64 overflow-auto rounded bg-zinc-100 p-3 text-xs dark:bg-zinc-800">{source}</pre>
      </div>
    );
  }

  // The SVG comes from Mermaid in strict mode, which sanitizes labels and drops scripts.
  return (
    <div
      role="img"
      aria-label="Architecture diagram"
      className="flex max-h-96 justify-center overflow-auto rounded bg-white p-2 [&_svg]:h-auto [&_svg]:max-w-full"
      dangerouslySetInnerHTML={{ __html: state.result.svg }}
    />
  );
}
