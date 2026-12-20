import { describe, expect, it } from "vitest";
import { isFinished, jobFailureMessage, progressLabel } from "./model";

describe("isFinished", () => {
  it("is true only for succeeded and failed", () => {
    expect(isFinished({ status: "queued" })).toBe(false);
    expect(isFinished({ status: "running" })).toBe(false);
    expect(isFinished({ status: "succeeded" })).toBe(true);
    expect(isFinished({ status: "failed" })).toBe(true);
  });
});

describe("progressLabel", () => {
  it("shows the file being written", () => {
    expect(progressLabel({ done: 2, total: 12 })).toBe("Writing file 3 of 12…");
  });

  it("falls back when there is no progress yet", () => {
    expect(progressLabel(undefined)).toMatch(/background/);
  });
});

describe("jobFailureMessage", () => {
  it("explains known codes", () => {
    expect(jobFailureMessage("llm_schema_invalid")).toMatch(/expected format/);
    expect(jobFailureMessage("plan_missing")).toMatch(/file plan/);
  });

  it("falls back to a generic message", () => {
    expect(jobFailureMessage("job_failed")).toBe("Code generation failed. Try again.");
    expect(jobFailureMessage(undefined)).toBe("Code generation failed. Try again.");
  });
});

import { isRunDone, runSummary, type SandboxRun } from "./model";

const base = { id: "r1", createdAt: "t", expiresAt: "t" };

describe("sandbox run helpers", () => {
  it("is done once it is not running", () => {
    expect(isRunDone({ status: "running" })).toBe(false);
    expect(isRunDone({ status: "finished" })).toBe(true);
    expect(isRunDone({ status: "expired" })).toBe(true);
  });

  it("summarizes a passing and a failing run", () => {
    const ok: SandboxRun = { ...base, status: "finished", result: { exitCode: 0, timedOut: false, durationMs: 1, logs: "", error: null } };
    const bad: SandboxRun = { ...base, status: "finished", result: { exitCode: 1, timedOut: false, durationMs: 1, logs: "", error: null } };
    expect(runSummary(ok)).toBe("Tests passed.");
    expect(runSummary(bad)).toBe("Tests failed (exit code 1).");
  });

  it("explains an expired run", () => {
    expect(runSummary({ ...base, status: "expired" })).toMatch(/expired after 30 minutes/);
  });
});
