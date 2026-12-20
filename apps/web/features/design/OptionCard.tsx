"use client";

import { useState } from "react";
import type { DesignOption } from "./model";

export interface OptionCardProps {
  option: DesignOption;
  recommended: boolean;
  selected: boolean;
  onSelect: () => void;
}

const COST_LABELS: Array<{ key: keyof DesignOption["costRange"]; label: string }> = [
  { key: "dev", label: "Dev" },
  { key: "test", label: "Test" },
  { key: "prod", label: "Prod" },
];

function Chip({ children }: { children: string }) {
  return (
    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
      {children}
    </span>
  );
}

/** One architecture option. Selecting it marks the card, and the diagram can be copied. */
export function OptionCard({ option, recommended, selected, onSelect }: OptionCardProps) {
  const [copied, setCopied] = useState(false);

  async function copyDiagram() {
    try {
      await navigator.clipboard.writeText(option.mermaid);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article
      aria-labelledby={`option-${option.id}`}
      className={[
        "flex flex-col gap-4 rounded-xl border bg-white p-5 shadow-sm transition duration-200 dark:bg-zinc-900",
        "hover:-translate-y-0.5 hover:shadow-lg",
        selected ? "border-emerald-500 ring-2 ring-emerald-500/40" : "border-zinc-200 dark:border-zinc-700",
      ].join(" ")}
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 id={`option-${option.id}`} className="text-base font-semibold">
            {option.name}
          </h3>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{option.summary}</p>
        </div>
        {recommended ? (
          <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-900">
            Recommended
          </span>
        ) : null}
      </header>

      <div className="flex flex-wrap gap-1.5" aria-label="Services">
        {option.services.map((s) => (
          <Chip key={s}>{s}</Chip>
        ))}
      </div>

      <dl className="grid grid-cols-3 gap-2 text-center">
        {COST_LABELS.map(({ key, label }) => (
          <div key={key} className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-800">
            <dt className="text-xs uppercase tracking-wide text-zinc-500">{label}</dt>
            <dd className="mt-0.5 text-xs font-medium">{option.costRange[key]}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <h4 className="font-medium text-emerald-700">Pros</h4>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {option.pros.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-medium text-amber-700">Cons</h4>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {option.cons.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-medium">Meets your SLOs</h4>
        <ul className="mt-1 space-y-1 text-sm">
          {option.sloFit.map((s) => (
            <li key={s} className="flex gap-2">
              <span aria-hidden="true" className="text-emerald-600">✓</span>
              <span>{s}</span>
            </li>
          ))}
        </ul>
      </div>

      <details className="group rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-700">
        <summary className="cursor-pointer font-medium">Diagram (Mermaid)</summary>
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            onClick={copyDiagram}
            className="rounded border px-2 py-1 text-xs transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <pre className="mt-2 max-h-64 overflow-auto rounded bg-zinc-100 p-3 text-xs dark:bg-zinc-800">{option.mermaid}</pre>
      </details>

      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={[
          "mt-auto rounded-lg px-3 py-2 text-sm font-medium transition",
          selected ? "bg-emerald-600 text-white" : "bg-zinc-900 text-white hover:bg-zinc-700",
        ].join(" ")}
      >
        {selected ? "Chosen" : "Choose this option"}
      </button>
    </article>
  );
}
