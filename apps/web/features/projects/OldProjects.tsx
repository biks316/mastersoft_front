"use client";

import { useCallback, useEffect, useState } from "react";
import { apiCall, describeApiError } from "@/lib/api";
import { config } from "@/lib/config";

export interface ProjectSummary {
  id: string;
  name: string;
  specApproved: boolean;
  hasPlan: boolean;
  hasCode: boolean;
  updatedAt: string;
}

export interface OldProjectsProps {
  token: string;
  /** Opens a project in the workspace. */
  onOpen: (project: ProjectSummary) => void;
}

/** Lists the team's saved projects. Opening one restores its plan and code from the server. */
export function OldProjects({ token, onOpen }: OldProjectsProps) {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(
    () => apiCall<{ projects: ProjectSummary[] }>("/projects", { baseUrl: config.apiUrl, token }),
    [token],
  );

  // Loads on open. Results are applied only if the component is still mounted with the same token.
  useEffect(() => {
    let cancelled = false;
    fetchList()
      .then((body) => {
        if (!cancelled) setProjects(body.projects);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(describeApiError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [fetchList]);

  function reload() {
    setLoading(true);
    setError(null);
    fetchList()
      .then((body) => setProjects(body.projects))
      .catch((err: unknown) => setError(describeApiError(err)))
      .finally(() => setLoading(false));
  }

  return (
    <section aria-labelledby="old-heading" className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="old-heading" className="text-lg font-semibold tracking-tight">Old projects</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Open a saved project to see its plan and code, or run it again.</p>
        </div>
        <button
          type="button"
          onClick={reload}
          disabled={loading}
          className="rounded-lg border px-3 py-2 text-sm transition hover:bg-zinc-100 disabled:opacity-50 dark:hover:bg-zinc-800"
        >
          {loading ? "Loading…" : "Refresh"}
        </button>
      </header>

      {error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      ) : null}

      {projects && projects.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-zinc-500">No saved projects yet. Start one from Discover.</p>
      ) : null}

      {projects && projects.length > 0 ? (
        <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
          {projects.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition hover:bg-zinc-50 dark:hover:bg-zinc-900">
              <div className="min-w-0">
                <p className="truncate font-medium">{p.name || "Untitled project"}</p>
                <p className="truncate font-mono text-xs text-zinc-500">{p.id}</p>
                <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                  <Badge on={p.specApproved} label="Spec" />
                  <Badge on={p.hasPlan} label="Plan" />
                  <Badge on={p.hasCode} label="Code" />
                  <span className="text-zinc-500">Updated {new Date(p.updatedAt).toLocaleString()}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpen(p)}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:-translate-y-px hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
              >
                Open
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function Badge({ on, label }: { on: boolean; label: string }) {
  return (
    <span
      className={[
        "rounded-full px-2 py-0.5 font-medium",
        on ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800",
      ].join(" ")}
    >
      {on ? "✓" : "–"} {label}
    </span>
  );
}
