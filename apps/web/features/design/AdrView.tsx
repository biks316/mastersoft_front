"use client";

import { useState } from "react";
import { adrToMarkdown, type StoredAdr } from "./model";

/** The decision record for the chosen option, with a copy-as-Markdown button. */
export function AdrView({ adr }: { adr: StoredAdr }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(adrToMarkdown(adr));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article aria-labelledby="adr-heading" className="space-y-4 rounded-xl border border-zinc-200 p-5 dark:border-zinc-700">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-zinc-500">Decision record {adr.id}</p>
          <h3 id="adr-heading" className="text-lg font-semibold">
            {adr.title}
          </h3>
        </div>
        <button type="button" onClick={copy} className="rounded border px-3 py-1 text-sm transition hover:bg-zinc-100 dark:hover:bg-zinc-800">
          {copied ? "Copied" : "Copy as Markdown"}
        </button>
      </header>
      <section>
        <h4 className="text-sm font-medium">Context</h4>
        <p className="mt-1 text-sm">{adr.context}</p>
      </section>
      <section>
        <h4 className="text-sm font-medium">Decision</h4>
        <p className="mt-1 text-sm">{adr.decision}</p>
      </section>
      <section>
        <h4 className="text-sm font-medium">Options considered</h4>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {adr.optionsConsidered.map((o) => (
            <span key={o} className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">
              {o}
            </span>
          ))}
        </div>
      </section>
      <section>
        <h4 className="text-sm font-medium">Consequences</h4>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
          {adr.consequences.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}
