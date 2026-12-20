"use client";

import { useState } from "react";
import { apiCall, describeApiError } from "@/lib/api";
import { config } from "@/lib/config";
import { AdrView } from "./AdrView";
import { OptionCard } from "./OptionCard";
import { orderOptions, type DesignOptionsResponse, type StoredAdr } from "./model";

export interface DesignStepProps {
  token: string;
  projectId: string;
}

/** Generates architecture options for the approved spec, lets the user choose one, and writes its ADR. */
export function DesignStep({ token, projectId }: DesignStepProps) {
  const [data, setData] = useState<DesignOptionsResponse | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adr, setAdr] = useState<StoredAdr | null>(null);
  const [busy, setBusy] = useState<"options" | "adr" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const base = { baseUrl: config.apiUrl, token };
  const path = `/projects/${encodeURIComponent(projectId)}/design`;

  async function generate() {
    setBusy("options");
    setError(null);
    setAdr(null);
    try {
      const result = await apiCall<DesignOptionsResponse>(`${path}/options`, { ...base, method: "POST", body: {} });
      setData(result);
      setSelectedId(result.recommendedId);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setBusy(null);
    }
  }

  async function writeAdr() {
    if (!selectedId) return;
    setBusy("adr");
    setError(null);
    try {
      const record = await apiCall<StoredAdr>(`${path}/adr`, {
        ...base,
        method: "POST",
        body: { optionId: selectedId },
      });
      setAdr(record);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setBusy(null);
    }
  }

  const selected = data?.options.find((o) => o.id === selectedId) ?? null;

  return (
    <section aria-labelledby="design-heading" className="mt-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="design-heading" className="text-lg font-semibold">
            2. Design: architecture options
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Options are built from the approved spec. Pick one to write its decision record.
          </p>
        </div>
        <button
          type="button"
          onClick={generate}
          disabled={busy !== null}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
        >
          {busy === "options" ? "Designing…" : data ? "Regenerate options" : "Generate options"}
        </button>
      </div>

      {busy === "options" ? (
        <div className="grid gap-4 md:grid-cols-2" aria-label="Loading options">
          {[0, 1].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
          ))}
        </div>
      ) : null}

      {data ? (
        <>
          <p className="rounded-lg border-l-4 border-emerald-500 bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
            <strong>Why this one:</strong> {data.reason}
          </p>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {orderOptions(data.options, data.recommendedId).map((option) => (
              <OptionCard
                key={option.id}
                option={option}
                recommended={option.id === data.recommendedId}
                selected={option.id === selectedId}
                onSelect={() => {
                  setSelectedId(option.id);
                  setAdr(null);
                }}
              />
            ))}
          </div>

          {selected ? (
            <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white/95 p-4 shadow-lg backdrop-blur dark:bg-zinc-900/95">
              <p className="text-sm">
                Selected: <strong>{selected.name}</strong>
              </p>
              <button
                type="button"
                onClick={writeAdr}
                disabled={busy !== null}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
              >
                {busy === "adr" ? "Writing decision…" : adr ? "Rewrite decision record" : "Write decision record"}
              </button>
            </div>
          ) : null}
        </>
      ) : null}

      {adr ? <AdrView adr={adr} /> : null}

      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </section>
  );
}
