"use client";

import { useState, type FormEvent } from "react";
import { apiCall, describeApiError } from "@/lib/api";
import { config } from "@/lib/config";
import { SpecPreview } from "./SpecPreview";
import {
  buildRoundMessage,
  initialAnswers,
  specProgress,
  type DiscoverQuestion,
  type DiscoverResponse,
  type SpecDraft,
} from "./model";

export interface DiscoverWizardProps {
  token: string;
  projectId: string;
  /** Called when the user starts a new project. The shell makes a new project id. */
  onNewProject: () => void;
  /** Called when the spec is approved, to move on to design. */
  onContinue: () => void;
}

type Phase = "start" | "chat" | "done";

interface Round {
  number: number;
  sent: string;
  reply: string;
}

const SAMPLE_IDEA = "An orders API for a small shop. Staff create and track orders.";

/**
 * Guided discovery: start with an idea, answer the model's questions round by round,
 * brainstorm freely, watch the spec fill in, then finalize once the model marks it complete.
 */
export function DiscoverWizard({ token, projectId, onNewProject, onContinue }: DiscoverWizardProps) {
  const [phase, setPhase] = useState<Phase>("start");
  const [idea, setIdea] = useState(SAMPLE_IDEA);
  const [response, setResponse] = useState<DiscoverResponse | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [extra, setExtra] = useState("");
  const [history, setHistory] = useState<Round[]>([]);
  const [spec, setSpec] = useState<SpecDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const base = { baseUrl: config.apiUrl, token };
  const path = `/projects/${encodeURIComponent(projectId)}/discover`;

  /** Sends one round and updates the chat, the answers and the spec preview. */
  async function sendRound(message: string, sentLabel: string) {
    setBusy(true);
    setError(null);
    try {
      const reply = await apiCall<DiscoverResponse>(`${path}/message`, {
        ...base,
        method: "POST",
        body: { message },
      });
      setResponse(reply);
      setAnswers(initialAnswers(reply.questions));
      setExtra("");
      setHistory((h) => [...h, { number: h.length + 1, sent: sentLabel, reply: reply.reply }]);
      setPhase("chat");
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function startDiscovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const built = buildRoundMessage([], {}, idea);
    if ("error" in built) return setError(built.error);
    await sendRound(built.message, idea.trim());
  }

  async function sendAnswers(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!response) return;
    const built = buildRoundMessage(response.questions, answers, extra);
    if ("error" in built) return setError(built.error);
    await sendRound(built.message, "Answers and ideas for this round");
  }

  async function finalize() {
    setBusy(true);
    setError(null);
    try {
      const final = await apiCall<SpecDraft>(`${path}/finalize`, { ...base, method: "POST", body: {} });
      setSpec(final);
      setPhase("done");
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setBusy(false);
    }
  }

  function startOver() {
    setPhase("start");
    onNewProject();
    setIdea(SAMPLE_IDEA);
    setResponse(null);
    setAnswers({});
    setExtra("");
    setHistory([]);
    setSpec(null);
    setError(null);
  }

  if (phase === "start") {
    return (
      <section aria-labelledby="discover-heading" className="mx-auto max-w-2xl space-y-6">
        <div>
          <h2 id="discover-heading" className="text-lg font-semibold tracking-tight">
            Describe your idea
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Architect will ask a few questions, then write a spec you approve before design starts.
          </p>
          <p className="mt-2 font-mono text-xs text-zinc-500">Project {projectId}</p>
        </div>
        <form onSubmit={startDiscovery} className="space-y-4">
          <label className="block text-sm font-medium">
            What do you want to build?
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              rows={5}
              className="mt-2 w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm shadow-sm transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 dark:border-zinc-700 dark:bg-zinc-900"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:-translate-y-px hover:bg-zinc-700 active:translate-y-0 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {busy ? "Starting…" : "Start discovery"}
          </button>
        </form>
        {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
      </section>
    );
  }

  if (phase === "done" && spec) {
    return (
      <section aria-labelledby="done-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="done-heading" className="text-lg font-semibold tracking-tight">
            Spec approved
          </h2>
          <div className="flex gap-2">
            <button type="button" onClick={startOver} className="rounded-lg border px-3 py-2 text-sm transition hover:bg-zinc-100 dark:hover:bg-zinc-800">
              Start a new project
            </button>
            <button
              type="button"
              onClick={onContinue}
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:-translate-y-px hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
            >
              Continue to design →
            </button>
          </div>
        </div>
        <SpecPreview draft={spec} />
      </section>
    );
  }

  if (!response) return null;
  const progress = specProgress(response.specDraft);

  return (
    <section aria-labelledby="chat-heading" className="grid gap-8 md:grid-cols-2">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 id="chat-heading" className="text-lg font-semibold">
            Round {history.length}: answer the questions
          </h2>
          <span className="text-xs text-zinc-600">
            {progress.filled}/{progress.total} sections filled
          </span>
        </div>

        <div className="rounded bg-zinc-100 p-3 text-sm dark:bg-zinc-800" aria-live="polite">
          {response.reply}
        </div>

        <form onSubmit={sendAnswers} className="space-y-4">
          {response.questions.map((q: DiscoverQuestion) => (
            <fieldset key={q.id} className="space-y-1">
              <label htmlFor={`q-${q.id}`} className="block text-sm font-medium">
                {q.text}
              </label>
              {q.options && q.options.length > 0 ? (
                <select
                  id={`q-${q.id}`}
                  value={answers[q.id] ?? ""}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                  className="w-full rounded border px-3 py-2"
                >
                  {q.options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`q-${q.id}`}
                  value={answers[q.id] ?? ""}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                  className="w-full rounded border px-3 py-2"
                />
              )}
              <p className="text-xs text-zinc-500">Default: {q.defaultAnswer}</p>
            </fieldset>
          ))}

          <label className="block text-sm">
            <span className="font-medium">Brainstorm: anything else?</span>
            <textarea
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              rows={3}
              placeholder="New features, constraints, risks, things you like or dislike"
              className="mt-1 w-full rounded border px-3 py-2"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className="rounded bg-zinc-900 px-3 py-2 text-white disabled:opacity-50">
              {busy ? "Sending…" : "Send answers"}
            </button>
            <button
              type="button"
              onClick={finalize}
              disabled={busy || !response.isComplete}
              className="rounded border px-3 py-2 disabled:opacity-50"
              title={response.isComplete ? "Approve this spec" : "The model is still asking questions"}
            >
              Approve spec
            </button>
          </div>
          {!response.isComplete ? (
            <p className="text-xs text-zinc-600">Approve becomes available when the model says the spec is complete.</p>
          ) : null}
          {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
        </form>

        {history.length > 1 ? (
          <details className="text-sm">
            <summary className="cursor-pointer">Earlier rounds ({history.length - 1})</summary>
            <ol className="mt-2 space-y-3">
              {history.slice(0, -1).map((r) => (
                <li key={r.number} className="rounded border p-2">
                  <p className="text-xs text-zinc-500">Round {r.number}: {r.sent}</p>
                  <p>{r.reply}</p>
                </li>
              ))}
            </ol>
          </details>
        ) : null}
      </div>

      <div className="rounded border p-4">
        <SpecPreview draft={response.specDraft} />
      </div>
    </section>
  );
}
