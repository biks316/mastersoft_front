"use client";

import { useEffect, useMemo, useState } from "react";
import { apiCall, ApiCallError, describeApiError } from "@/lib/api";
import { config } from "@/lib/config";
import { CodeView } from "./CodeView";
import { FileExplorer } from "./FileExplorer";
import { buildFileTree, languageFor } from "./fileTree";
import {
  isFinished,
  isRunDone,
  jobFailureMessage,
  progressLabel,
  runSummary,
  type GeneratedFile,
  type GeneratePlan,
  type JobStatusResponse,
  type SandboxRun,
} from "./model";
import { closeTab, NO_TABS, openTab, type EditorTabs } from "./tabs";
import { currentContent, dirtyPaths, isDirty, withoutDraft, type Drafts } from "./drafts";
import { FRAMEWORK_CHOICES } from "./frameworks";

export type WorkspaceView = "plan" | "code" | "run";

/** What the server keeps for a project: enough to reopen its plan and code. */
interface SavedProject {
  plan: GeneratePlan | null;
  framework: string | null;
  filesJobId: string | null;
}

export interface GenerateWorkspaceProps {
  token: string;
  projectId: string;
  view: WorkspaceView;
  onNavigate: (view: WorkspaceView) => void;
}

const POLL_MS = 2000;
const MAX_POLLS = 150; // about five minutes

/**
 * Plan, code and run for one project. The three views share state, so switching between them
 * keeps a running job or a sandbox run visible.
 */
export function GenerateWorkspace({ token, projectId, view, onNavigate }: GenerateWorkspaceProps) {
  const [plan, setPlan] = useState<GeneratePlan | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobProgress, setJobProgress] = useState<{ done: number; total: number } | undefined>(undefined);
  const [filesJobId, setFilesJobId] = useState<string | null>(null);
  const [files, setFiles] = useState<GeneratedFile[] | null>(null);
  const [tabs, setTabs] = useState<EditorTabs>(NO_TABS);
  const [drafts, setDrafts] = useState<Drafts>({});
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("");
  const [copied, setCopied] = useState(false);
  const [framework, setFramework] = useState<string | null>(null);
  // The sandbox has a Python runner only; Java and Node projects are saved but not run.
  const canRunInSandbox = FRAMEWORK_CHOICES.find((f) => f.id === framework)?.runnable ?? false;
  const [change, setChange] = useState("");
  const [runId, setRunId] = useState<string | null>(null);
  const [run, setRun] = useState<SandboxRun | null>(null);
  const [busy, setBusy] = useState<"plan" | "clone" | "files" | "run" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const path = `/projects/${encodeURIComponent(projectId)}`;

  // Poll the files job until it finishes. A limit stops a stuck job from polling forever.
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
        setJobProgress(job.progress);
        if (isFinished(job)) {
          setJobId(null);
          setBusy(null);
          if (job.status === "succeeded" && job.result) {
            setFiles(job.result.files);
            setFilesJobId(jobId);
            const first = job.result.files[0]?.path;
            if (first) setTabs(openTab(NO_TABS, first));
            onNavigate("code");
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
    // onNavigate is recreated on each shell render; the job itself is identified by jobId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // On open (and after a reload), restore the saved plan and the latest code for this project.
  useEffect(() => {
    let cancelled = false;
    const requestBase = { baseUrl: config.apiUrl, token };
    (async () => {
      try {
        const saved = await apiCall<SavedProject>(path, requestBase);
        if (cancelled) return;
        if (saved.plan) setPlan(saved.plan);
        if (saved.framework) setFramework(saved.framework);
        if (saved.filesJobId) {
          const job = await apiCall<JobStatusResponse>(`${path}/jobs/${encodeURIComponent(saved.filesJobId)}`, requestBase);
          if (cancelled || !job.result) return;
          setFiles(job.result.files);
          setFilesJobId(saved.filesJobId);
          const first = job.result.files[0]?.path;
          if (first) setTabs(openTab(NO_TABS, first));
        }
      } catch (err) {
        // A new project has nothing saved yet, so a missing project is not an error.
        if (!cancelled && !(err instanceof ApiCallError && err.status === 404)) setError(describeApiError(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [path, token]);

  async function makePlan() {
    if (!framework) return;
    setBusy("plan");
    setError(null);
    try {
      setPlan(
        await apiCall<GeneratePlan>(`${path}/generate/plan`, {
          baseUrl: config.apiUrl,
          token,
          method: "POST",
          body: { framework },
        }),
      );
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setBusy(null);
    }
  }

  /** Clones the framework's starter from start.spring.io and saves it as the project's code (no model call). */
  async function cloneStarter() {
    setBusy("clone");
    setError(null);
    try {
      const starter = await apiCall<{ jobId: string; framework: string; files: GeneratedFile[] }>(`${path}/clone`, {
        baseUrl: config.apiUrl,
        token,
        method: "POST",
        body: {},
      });
      setFiles(starter.files);
      setFilesJobId(starter.jobId);
      setTabs(NO_TABS);
      setDrafts({});
      setRun(null);
      onNavigate("code");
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
    setTabs(NO_TABS);
    setDrafts({});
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

  /** Sends a change request for the saved code. The change is a new job; the result replaces the code when it finishes. */
  async function requestChange() {
    if (!filesJobId || !change.trim()) return;
    setBusy("files");
    setError(null);
    try {
      const started = await apiCall<{ jobId: string }>(`${path}/jobs/${encodeURIComponent(filesJobId)}/refine`, {
        baseUrl: config.apiUrl,
        token,
        method: "POST",
        body: { instruction: change.trim() },
      });
      setJobProgress(undefined);
      setJobId(started.jobId);
      setChange("");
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

  const fileTree = useMemo(() => buildFileTree((files ?? []).map((f) => f.path)), [files]);
  const visibleTree = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return fileTree;
    return buildFileTree((files ?? []).map((f) => f.path).filter((p) => p.toLowerCase().includes(needle)));
  }, [files, fileTree, filter]);
  const activeFile = files?.find((f) => f.path === tabs.active) ?? null;
  const activeValue = activeFile ? currentContent(files ?? [], drafts, activeFile.path) : null;
  const unsaved = files ? dirtyPaths(files, drafts) : [];

  function selectFile(filePath: string) {
    setTabs((t) => openTab(t, filePath));
  }

  /** Saves one edited file back to the job's stored result. */
  async function saveFile(filePath: string) {
    if (!files || !isDirty(files, drafts, filePath)) return;
    if (!filesJobId) {
      setError("Write code from the Plan step before saving changes. The starter is read-only.");
      return;
    }
    const content = drafts[filePath] ?? "";
    setSaving(true);
    setError(null);
    try {
      await apiCall(`${path}/jobs/${encodeURIComponent(filesJobId)}/files`, {
        baseUrl: config.apiUrl,
        token,
        method: "POST",
        body: { path: filePath, content },
      });
      setFiles((list) => list?.map((f) => (f.path === filePath ? { ...f, content } : f)) ?? null);
      // Keep the draft if the user typed more while the save was in flight.
      setDrafts((d) => (d[filePath] === content ? withoutDraft(d, filePath) : d));
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setSaving(false);
    }
  }

  /** Closes a tab. An unsaved file asks first, and closing discards its draft. */
  function closeFile(filePath: string) {
    if (files && isDirty(files, drafts, filePath) && !window.confirm(`Discard unsaved changes to ${filePath}?`)) return;
    setDrafts((d) => withoutDraft(d, filePath));
    setTabs((t) => closeTab(t, filePath));
  }

  async function copyActiveFile() {
    if (activeValue === null) return;
    try {
      await navigator.clipboard.writeText(activeValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="space-y-5"
      onKeyDown={(event) => {
        // Editor shortcuts: Cmd/Ctrl+W closes the active tab, Cmd/Ctrl+P jumps to the file search.
        if (view !== "code" || !(event.metaKey || event.ctrlKey)) return;
        if (event.key.toLowerCase() === "w" && tabs.active) {
          event.preventDefault();
          closeFile(tabs.active);
        }
        if (event.key.toLowerCase() === "p") {
          event.preventDefault();
          document.getElementById("file-search")?.focus();
        }
      }}
    >
      {error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      ) : null}

      {view === "plan" ? (
        <section aria-labelledby="plan-heading" className="space-y-5">
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Framework</legend>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {FRAMEWORK_CHOICES.map((f) => {
                const selected = framework === f.id;
                return (
                  <label
                    key={f.id}
                    className={[
                      "cursor-pointer rounded-xl border p-4 transition hover:shadow-sm",
                      selected ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40" : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-800",
                    ].join(" ")}
                  >
                    <input
                      type="radio"
                      name="framework"
                      value={f.id}
                      checked={selected}
                      onChange={() => setFramework(f.id)}
                      className="sr-only"
                    />
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-medium">{f.label}</span>
                      {f.recommended ? <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs text-white">Recommended</span> : null}
                    </span>
                    <span className="mt-1 block text-sm text-zinc-600 dark:text-zinc-400">{f.hint}</span>
                  </label>
                );
              })}
            </div>
            {!framework ? <p className="text-sm text-amber-700 dark:text-amber-400">Choose a framework to make the plan.</p> : null}
          </fieldset>

          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="plan-heading" className="text-lg font-semibold tracking-tight">Plan</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">The files this project needs, and why.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={makePlan}
                disabled={busy !== null || !framework}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:-translate-y-px hover:bg-zinc-700 active:translate-y-0 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
              >
                {busy === "plan" ? "Planning…" : plan ? "Re-plan files" : "Plan files"}
              </button>
              {framework?.startsWith("spring-boot") ? (
                <button
                  type="button"
                  onClick={cloneStarter}
                  disabled={busy !== null}
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:-translate-y-px hover:border-zinc-500 active:translate-y-0 disabled:opacity-50 dark:border-zinc-700"
                >
                  {busy === "clone" ? "Cloning…" : "Clone starter"}
                </button>
              ) : null}
              <button
                type="button"
                onClick={writeFiles}
                disabled={!plan || busy !== null}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:-translate-y-px hover:bg-emerald-500 active:translate-y-0 disabled:opacity-50"
              >
                {busy === "files" ? "Starting…" : "Write code →"}
              </button>
            </div>
          </header>

          {plan ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {plan.files.map((f) => (
                <article key={f.path} className="rounded-xl border border-zinc-200 p-4 transition hover:border-zinc-400 hover:shadow-sm dark:border-zinc-800">
                  <code className="block truncate font-mono text-xs text-emerald-700 dark:text-emerald-400">{f.path}</code>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{f.purpose}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-zinc-500">Click “Plan files” to see the file list.</p>
          )}

          {plan && (plan.assumptions.length > 0 || plan.todos.length > 0) ? (
            <div className="grid gap-4 md:grid-cols-2">
              {plan.assumptions.length > 0 ? (
                <details open className="rounded-xl border p-4 text-sm">
                  <summary className="cursor-pointer font-medium">Assumptions ({plan.assumptions.length})</summary>
                  <ul className="mt-2 list-disc space-y-1 pl-5">{plan.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
                </details>
              ) : null}
              {plan.todos.length > 0 ? (
                <details open className="rounded-xl border p-4 text-sm">
                  <summary className="cursor-pointer font-medium">To do before deploy ({plan.todos.length})</summary>
                  <ul className="mt-2 list-disc space-y-1 pl-5">{plan.todos.map((t) => <li key={t}>{t}</li>)}</ul>
                </details>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {view === "code" ? (
        <section aria-labelledby="code-heading" className="space-y-4">

          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="code-heading" className="text-lg font-semibold tracking-tight">Code</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Read-only. Open a file from the tree, or press Ctrl/⌘+P to search.</p>
            </div>
            {!files ? (
              <button
                type="button"
                onClick={writeFiles}
                disabled={!plan || busy !== null}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:-translate-y-px hover:bg-emerald-500 disabled:opacity-50"
              >
                {busy === "files" ? "Writing code…" : "Write code"}
              </button>
            ) : null}
          </header>

          {files && filesJobId ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void requestChange();
              }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <label className="sr-only" htmlFor="change-request">Describe a change</label>
              <input
                id="change-request"
                value={change}
                onChange={(event) => setChange(event.target.value)}
                placeholder="Describe a change, e.g. add input validation to the orders endpoint"
                disabled={busy !== null || unsaved.length > 0}
                className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
              />
              <button
                type="submit"
                disabled={busy !== null || !change.trim() || unsaved.length > 0}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:-translate-y-px hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
              >
                {busy === "files" ? "Applying…" : "Apply change"}
              </button>
            </form>
          ) : null}
          {unsaved.length > 0 && files ? (
            <p className="text-xs text-amber-700 dark:text-amber-400">Save your edits before asking for a change.</p>
          ) : null}

          {jobId ? (
            <div className="space-y-2" aria-live="polite">
              <p className="text-sm text-zinc-600">{progressLabel(jobProgress)}</p>
              <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${jobProgress && jobProgress.total > 0 ? Math.round((jobProgress.done / jobProgress.total) * 100) : 5}%` }}
                />
              </div>
            </div>
          ) : null}

          {!files && !jobId ? (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-zinc-500">
              {plan ? "No code yet. Write it from the plan." : "Make a plan first, then write the code."}
            </p>
          ) : null}

          {files ? (
            <div className="flex min-h-[28rem] flex-col overflow-hidden rounded-xl border border-zinc-800 bg-[#0d1117] text-zinc-200 shadow-lg md:h-[70vh]">
              <div role="tablist" aria-label="Open files" className="flex overflow-x-auto border-b border-white/10 bg-[#161b22]">
                {tabs.open.map((p) => {
                  const selected = p === tabs.active;
                  return (
                    <div
                      key={p}
                      className={[
                        "group flex shrink-0 items-center gap-2 border-r border-white/10 px-3 py-2 font-mono text-xs transition-colors",
                        selected ? "bg-[#0d1117] text-white" : "text-zinc-400 hover:bg-white/5",
                      ].join(" ")}
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setTabs((t) => ({ ...t, active: p }))}
                        className="max-w-[14rem] truncate text-left"
                      >
                        {p.split("/").pop()}
                        {files && isDirty(files, drafts, p) ? <span aria-label="unsaved" className="ml-1 text-amber-400">●</span> : null}
                      </button>
                      <button
                        type="button"
                        aria-label={`Close ${p}`}
                        onClick={() => closeFile(p)}
                        className="rounded px-1 text-zinc-500 opacity-0 transition hover:bg-white/10 hover:text-white group-hover:opacity-100 focus:opacity-100"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
                <div className="ml-auto flex shrink-0 items-center px-2">
                  <button
                    type="button"
                    onClick={copyActiveFile}
                    disabled={!activeFile}
                    className="rounded border border-white/10 px-2 py-1 text-xs text-zinc-300 transition hover:bg-white/10 disabled:opacity-40"
                  >
                    {copied ? "Copied" : "Copy file"}
                  </button>
                </div>
              </div>

              <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                <aside className="flex max-h-56 shrink-0 flex-col border-b border-white/10 md:max-h-none md:w-60 md:border-b-0 md:border-r">
                  <div className="p-2">
                    <input
                      id="file-search"
                      type="search"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                      placeholder="Search files"
                      aria-label="Search files"
                      className="w-full rounded-md border border-white/10 bg-[#0d1117] px-2 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="min-h-0 flex-1 overflow-auto px-1 pb-2">
                    <FileExplorer tree={visibleTree} selectedPath={tabs.active} onSelect={selectFile} />
                  </div>
                </aside>

                <div className="min-h-0 min-w-0 flex-1 overflow-auto">
                  {activeFile && activeValue !== null ? (
                    <div className="h-full min-h-[24rem]">
                      <CodeView
                        path={activeFile.path}
                        value={activeValue}
                        onChange={(value) => setDrafts((d) => ({ ...d, [activeFile.path]: value }))}
                        onSave={() => void saveFile(activeFile.path)}
                      />
                    </div>
                  ) : (
                    <p className="p-6 text-sm text-zinc-500">Select a file to see its code.</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#161b22] px-3 py-1.5 text-xs text-zinc-400">
                <span className="truncate font-mono">{activeFile ? activeFile.path : `${files.length} files`}</span>
                <span className="flex gap-3">
                  <span className={unsaved.length > 0 ? "text-amber-400" : undefined}>
                    {saving ? "Saving…" : unsaved.length > 0 ? `${unsaved.length} unsaved` : "All saved"}
                  </span>
                  {activeFile ? <span>{languageFor(activeFile.path)}</span> : null}
                  {activeValue !== null ? <span>{activeValue.split("\n").length} lines</span> : null}
                  <span>{files.length} files</span>
                </span>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {view === "run" ? (
        <section aria-labelledby="run-heading" className="space-y-4">
          {framework && !canRunInSandbox ? (
            <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              Java and Node projects can’t run in the sandbox yet. The sandbox only runs Python, so the code here is saved but not executed.
            </p>
          ) : null}
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="run-heading" className="text-lg font-semibold tracking-tight">Run</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Installs dependencies and runs the tests in a temporary container. It is deleted after 30 minutes.
              </p>
            </div>
            <button
              type="button"
              onClick={runInSandbox}
              disabled={!files || !filesJobId || busy !== null || unsaved.length > 0 || !canRunInSandbox}
              title={canRunInSandbox ? undefined : "Only Python projects can run in the sandbox yet."}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:-translate-y-px hover:bg-emerald-500 disabled:opacity-50"
            >
              {busy === "run" ? "Starting…" : run ? "Run again" : "▶ Run in sandbox"}
            </button>
          </header>

          {!files ? (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-zinc-500">Write the code first, then run it here.</p>
          ) : null}
          {unsaved.length > 0 ? (
            <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Save your changes in the Code tab before running ({unsaved.length} unsaved).
            </p>
          ) : null}

          {run ? (
            <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#0d1117] text-zinc-200 shadow-lg" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#161b22] px-4 py-2 text-xs">
                <span className="font-medium">{runSummary(run)}</span>
                <span className="text-zinc-400">
                  {run.result ? `exit ${run.result.exitCode}` : run.status === "running" ? "running" : run.status}
                  {run.result ? ` · ${Math.round(run.result.durationMs / 1000)}s` : ""}
                </span>
              </div>
              <pre aria-label="Sandbox logs" className="max-h-[28rem] min-h-[10rem] overflow-auto whitespace-pre-wrap p-4 font-mono text-xs leading-5">
                {run.result?.logs || (run.status === "running" ? "Starting sandbox…" : "No output.")}
              </pre>
              {run.result?.error ? <p className="border-t border-white/10 px-4 py-2 text-sm text-red-300">{run.result.error}</p> : null}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
