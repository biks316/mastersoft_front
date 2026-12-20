"use client";

import { useState, useSyncExternalStore } from "react";
import type { ProjectSummary } from "@architect/shared";
import { loadSession, signOut, type Session } from "@/lib/auth";
import { LoginForm } from "@/features/auth/LoginForm";
import { DiscoverWizard } from "@/features/discover/DiscoverWizard";
import { ProjectsDashboard } from "@/features/dashboard/ProjectsDashboard";

// No backend endpoint lists projects yet, so the dashboard stays empty.
const projects: ProjectSummary[] = [];

const noopSubscribe = () => () => {};

export function AppShell() {
  // Server and first client render both return nothing, so the stored session is read only after mount.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const [session, setSession] = useState<Session | null>(() =>
    typeof window === "undefined" ? null : loadSession(),
  );

  if (!mounted) return null;

  if (!session) {
    return <LoginForm onSignedIn={setSession} />;
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-600">Signed in as {session.email}</p>
        <button
          type="button"
          onClick={() => {
            signOut();
            setSession(null);
          }}
          className="rounded border px-3 py-1 text-sm"
        >
          Sign out
        </button>
      </div>
      <div className="mt-6">
        <ProjectsDashboard projects={projects} />
      </div>
      <DiscoverWizard token={session.idToken} />
    </div>
  );
}
