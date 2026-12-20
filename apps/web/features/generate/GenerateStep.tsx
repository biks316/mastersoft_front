"use client";

import { useEffect, useState } from "react";
import { apiCall, describeApiError } from "@/lib/api";
import { config } from "@/lib/config";
import {
  isFinished,
  isRunDone,
  jobFailureMessage,
  runSummary,
  type GeneratedFile,
  type GeneratePlan,
  type JobStatusResponse,
  type SandboxRun,
} from "./model";

export interface GenerateStepProps {
  token: string;
  projectId: string;
}

const POLL_MS = 2000;
const MAX_POLLS = 150; // about five minutes

/** Plans the project's files, writes their contents as a background job, runs them in a sandbox, and shows the results. */
export function GenerateStep({ token, projectId }: GenerateStepProps) {
  const [plan, setPlan] = useState<GeneratePlan | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [filesJobId, setFilesJobId] = useState<string | null>(null);
  const [files, setFiles] = useState<GeneratedFile[] | null>(null);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [run, setRun] = useState<SandboxRun | null>(null);
  const [busy, setBusy] = useState<"plan" | "files" | "run" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const path = `/projects/${encodeURIComponent(projectId)}`;

  // Poll the files job until it finishes, with a limit so a stuck job cannot poll forever.
  useEffect(() => {
    if (!jobId) return;
    const requestBase = { baseUrl: config.apiUrl, token };
    let cancelled = false;
    let polls = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = async () => {
      polls += 1;
      try {
        const job = await apiCall<JobStatusResponse>(`${path}/jobs/${encodeURIComponent(jobId)}`, requestBase);
        if (cancelled) return;
        if (isFinished(job)) {
          setJobId(null);
          setBusy(null);
          if (job.status === "succeeded" && job.result) {
            setFiles(job.result.files);
            setFilesJobId(jobId);
            setSelectedPath(job.result.files[0]?.path ?? null);
          } else {
            setError(jobFailureMessage(job.error));
          }
          return;
        }
        if (polls >= MAX_POLLS) {
          setJobId(null);
          setBusy(null);
          setError("Code generation is taking too long. Check again later.");
          return;
        }
        timer = setTimeout(tick, POLL_MS);
      } catch (err) {
        if (cancelled) return;
        setJobId(null);
        setBusy(null);
        setError(describeApiError(err));
      }
    };

    timer = setTimeout(tick, POLL_MS);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [jobId, token, path]);

  // Poll the sandbox run until it is done. The backend tears the run down at 30 minutes, which also ends polling.
  useEffect(() => {
    if (!runId) return;
    const requestBase = { baseUrl: config.apiUrl, token };
    let cancelled = false;
    let polls = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = async () => {
      polls += 1;
      try {
        const current = await apiCall<SandboxRun>(`${path}/sandbox/runs/${encodeURIComponent(runId)}`, requestBase);
        if (cancelled) return;
        setRun(current);
        if (isRunDone(current) || polls >= MAX_POLLS) {
          setRunId(null);
          setBusy(null);
          return;
        }
        timer = setTimeout(tick, POLL_MS);
      } catch (err) {
        if (cancelled) return;
        setRunId(null);
        setBusy(null);
        setError(describeApiError(err));
      }
    };

    timer = setTimeout(tick, POLL_MS);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [runId, token, path]);

  async function makePlan() {
    setBusy("plan");
    setError(null);
    setFiles(null);
    setRun(null);
    try {
      setPlan(await apiCall<GeneratePlan>(`${path}/generate/plan`, { baseUrl: config.apiUrl, token, method: "POST", body: {} }));
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setBusy(null);
    }
  }

  async function writeFiles() {
    setBusy("files");
    setError(null);
    setFiles(null);
    setRun(null);
    try {
      const started = await apiCall<{ jobId: string }>(`${path}/generate/files`, {
        baseUrl: config.apiUrl,
        token,
        method: "POST",
        body: {},
      });
      setJobId(started.jobId);
    } catch (err) {
      setBusy(null);
      setError(describeApiError(err));
    }
  }

  async function runInSandbox() {
    if (!filesJobId) return;
    setBusy("run");
    setError(null);
    setRun(null);
    try {
      const started = await apiCall<SandboxRun>(`${path}/sandbox/runs`, {
        baseUrl: config.apiUrl,
        token,
        method: "POST",
        body: { jobId: filesJobId },
      });
      setRun(started);
      setRunId(started.id);
    } catch (err) {
      setBusy(null);
      setError(describeApiError(err));
    }
  }

  const current = files?.find((f) => f.path === selectedPath) ?? null;

  return (
    <section aria-labelledby="generate-heading" className="mt-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="generate-heading" className="text-lg font-semibold">
            3. Generate: code for the chosen design
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Plan the files, write their contents, then run them in a temporary sandbox. Nothing is deployed from here.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={makePlan}
            disabled={busy !== null}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
          >
            {busy === "plan" ? "Planning…" : plan ? "Re-plan files" : "Plan files"}
          </button>
          <button
            type="button"
            onClick={writeFiles}
            disabled={!plan || busy !== null}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {busy === "files" ? "Writing code…" : "Write code"}
          </button>
        </div>
      </div>

      {plan ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-medium">Planned files ({plan.files.length})</h3>
            <ul className="mt-2 space-y-2 text-sm">
              {plan.files.map((f) => (
                <li key={f.path}>
                  <code className="font-mono text-xs">{f.path}</code>
                  <span className="block text-zinc-600 dark:text-zinc-400">{f.purpose}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-4 text-sm">
            {plan.assumptions.length > 0 ? (
              <div>
                <h3 className="font-medium">Assumptions</h3>
                <ul className="mt-1 list-disc pl-4">
                  {plan.assumptions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {plan.todos.length > 0 ? (
              <div>
                <h3 className="font-medium">To do before deploy</h3>
                <ul className="mt-1 list-disc pl-4">
                  {plan.todos.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {jobId ? <p className="text-sm text-zinc-600">Writing files in the background. This can take a minute.</p> : null}

      {files ? (
        <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
          <ul aria-label="Generated files" className="space-y-1 text-sm">
            {files.map((f) => (
              <li key={f.path}>
                <button
                  type="button"
                  onClick={() => setSelectedPath(f.path)}
                  aria-pressed={f.path === selectedPath}
                  className={[
                    "w-full truncate rounded px-2 py-1 text-left font-mono text-xs",
                    f.path === selectedPath ? "bg-zinc-900 text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800",
                  ].join(" ")}
                >
                  {f.path}
                </button>
              </li>
            ))}
          </ul>
          {current ? (
            <pre
              aria-label={`Contents of ${current.path}`}
              className="max-h-[32rem] overflow-auto rounded-lg bg-zinc-950 p-4 text-xs text-zinc-100"
            >
              {current.content}
            </pre>
          ) : null}
        </div>
      ) : null}

      {files && filesJobId ? (
        <div className="space-y-3 rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium">Run in sandbox</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Installs dependencies and runs the tests in a temporary container. It is deleted after 30 minutes.
              </p>
            </div>
            <button
              type="button"
              onClick={runInSandbox}
              disabled={busy !== null}
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
            >
              {busy === "run" ? "Starting…" : run ? "Run again" : "Run in sandbox"}
            </button>
          </div>

          {run ? (
            <div className="space-y-2" aria-live="polite">
              <p className="text-sm font-medium">{runSummary(run)}</p>
              {run.result ? (
                <pre
                  aria-label="Sandbox logs"
                  className="max-h-80 overflow-auto rounded-lg bg-zinc-950 p-4 text-xs text-zinc-100"
                >
                  {run.result.logs || "(no output)"}
                </pre>
              ) : null}
              {run.result?.error ? <p className="text-sm text-red-700">{run.result.error}</p> : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </section>
  );
}
