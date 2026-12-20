// Types for the generate step. These mirror the backend's generate/plan, generate/files and jobs responses.

export interface PlannedFile {
  path: string;
  purpose: string;
}

export interface GeneratePlan {
  files: PlannedFile[];
  assumptions: string[];
  todos: string[];
}

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface JobStatusResponse {
  id: string;
  kind: string;
  status: "queued" | "running" | "succeeded" | "failed";
  error?: string;
  /** Files written so far, while the job runs. */
  progress?: { done: number; total: number };
  result?: { files: GeneratedFile[] };
}

/** The progress line while a job runs, e.g. "Writing file 3 of 12". */
export function progressLabel(progress: { done: number; total: number } | undefined): string {
  if (!progress || progress.total === 0) return "Writing files in the background. This can take a minute.";
  const current = Math.min(progress.done + 1, progress.total);
  return `Writing file ${current} of ${progress.total}…`;
}

/** True once a job will not change again. */
export function isFinished(job: Pick<JobStatusResponse, "status">): boolean {
  return job.status === "succeeded" || job.status === "failed";
}

/** A short message for a failed job, from its error code. Codes are stable; no model output is shown. */
export function jobFailureMessage(code: string | undefined): string {
  switch (code) {
    case "llm_schema_invalid":
    case "schema_invalid":
      return "The generated files did not match the expected format. Try again.";
    case "llm_model_error":
    case "model_error":
      return "The AI model could not write the files. Try again in a moment.";
    case "plan_missing":
      return "Create the file plan first.";
    default:
      return "Code generation failed. Try again.";
  }
}

// Sandbox run: the backend starts a temporary task that runs the generated code.
export type SandboxRunStatus = "running" | "finished" | "failed" | "expired";

export interface SandboxRunResult {
  exitCode: number;
  timedOut: boolean;
  durationMs: number;
  logs: string;
  error: string | null;
}

export interface SandboxRun {
  id: string;
  status: SandboxRunStatus;
  createdAt: string;
  expiresAt: string;
  result?: SandboxRunResult;
  error?: string;
}

/** True once a run needs no more polling. */
export function isRunDone(run: Pick<SandboxRun, "status">): boolean {
  return run.status !== "running";
}

/** A one-line summary of a run for the user. */
export function runSummary(run: SandboxRun): string {
  switch (run.status) {
    case "running":
      return "Running in a temporary sandbox…";
    case "expired":
      return "This run expired after 30 minutes and its files were deleted.";
    case "failed":
      return run.error === "task_stopped_without_result"
        ? "The sandbox stopped before it reported a result."
        : "The sandbox run failed. Try again.";
    case "finished":
      if (!run.result) return "Finished.";
      if (run.result.timedOut) return "Stopped: the run took too long.";
      return run.result.exitCode === 0 ? "Tests passed." : `Tests failed (exit code ${run.result.exitCode}).`;
  }
}
