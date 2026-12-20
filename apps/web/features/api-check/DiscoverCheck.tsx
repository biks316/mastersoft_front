"use client";

import { useState, type FormEvent } from "react";
import { apiCall, ApiCallError } from "@/lib/api";
import { config } from "@/lib/config";

export interface DiscoverCheckProps {
  token: string;
}

/** Sends one message to POST /projects/:id/discover/message and shows the raw response. */
export function DiscoverCheck({ token }: DiscoverCheckProps) {
  const [projectId, setProjectId] = useState("demo-1");
  const [message, setMessage] = useState("An orders API for a small shop. Staff create and track orders.");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    setResult(null);
    try {
      const body = await apiCall(`/projects/${encodeURIComponent(projectId)}/discover/message`, {
        baseUrl: config.apiUrl,
        token,
        method: "POST",
        body: { message },
      });
      setStatus("200 OK");
      setResult(JSON.stringify(body, null, 2));
    } catch (err) {
      if (err instanceof ApiCallError) {
        setStatus(`${err.status} ${err.code}`);
        setResult(err.details ? JSON.stringify(err.details, null, 2) : null);
      } else {
        setStatus("Network error. Check the API URL and CORS settings.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="discover-check-heading" className="mt-8 space-y-4">
      <h2 id="discover-check-heading" className="text-lg font-semibold">Discover: test call</h2>
      <form onSubmit={send} className="space-y-3">
        <label className="block text-sm">
          Project id
          <input
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          Message
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={busy || !message.trim()}
          className="rounded bg-zinc-900 px-3 py-2 text-white disabled:opacity-50"
        >
          {busy ? "Sending…" : "Send"}
        </button>
      </form>
      {status ? <p className="text-sm font-medium">{status}</p> : null}
      {result ? (
        <pre className="max-h-96 overflow-auto rounded bg-zinc-100 p-3 text-xs dark:bg-zinc-800">{result}</pre>
      ) : null}
    </section>
  );
}
