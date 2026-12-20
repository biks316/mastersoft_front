"use client";

import { useState, type FormEvent } from "react";
import { apiCall, ApiCallError } from "@/lib/api";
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
}

type Phase = "start" | "chat" | "done";

interface Round {
  number: number;
  sent: string;
  reply: string;
}

const SAMPLE_IDEA = "An orders API for a small shop. Staff create and track orders.";

function newProjectId(): string {
  return `p-${Date.now().toString(36)}`;
}

function errorText(err: unknown): string {
  if (err instanceof ApiCallError) {
    return err.status === 401
      ? "Your session expired. Sign out and sign in again."
      : `Request failed (${err.status}: ${err.code}).`;
  }
  return "Network error. Check the API URL and that the server allows this origin.";
}

/**
 * Guided discovery: start with an idea, answer the model's questions round by round,
 * brainstorm freely, watch the spec fill in, then finalize once the model marks it complete.
 */
export function DiscoverWizard({ token }: DiscoverWizardProps) {
  const [phase, setPhase] = useState<Phase>("start");
  const [projectId, setProjectId] = useState(newProjectId);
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
      setError(errorText(err));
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
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  function startOver() {
    setPhase("start");
    setProjectId(newProjectId());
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
      <section aria-labelledby="discover-heading" className="mt-8 space-y-4">
        <h2 id="discover-heading" className="text-lg font-semibold">
          1. Discover: describe your idea
        </h2>
        <form onSubmit={startDiscovery} className="space-y-3">
          <label className="block text-sm">
            Project id
            <input
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            What do you want to build?
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              rows={4}
              className="mt-1 w-full rounded border px-3 py-2"
            />
          </label>
          <button type="submit" disabled={busy} className="rounded bg-zinc-900 px-3 py-2 text-white disabled:opacity-50">
            {busy ? "Starting…" : "Start discovery"}
          </button>
        </form>
        {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
      </section>
    );
  }

  if (phase === "done" && spec) {
    return (
      <section aria-labelledby="done-heading" className="mt-8 space-y-4">
        <h2 id="done-heading" className="text-lg font-semibold">
          Discovery complete: approved spec
        </h2>
        <SpecPreview draft={spec} />
        <button type="button" onClick={startOver} className="rounded border px-3 py-2 text-sm">
          Start a new project
        </button>
      </section>
    );
  }

  if (!response) return null;
  const progress = specProgress(response.specDraft);

  return (
    <section aria-labelledby="chat-heading" className="mt-8 grid gap-8 md:grid-cols-2">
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
