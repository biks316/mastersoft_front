"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { hrefWithProject, projectIdFromSearch } from "@/lib/projectUrl";
import { loadSession, signOut, type Session } from "@/lib/auth";
import { LoginForm } from "@/features/auth/LoginForm";
import { DiscoverWizard } from "@/features/discover/DiscoverWizard";
import { DesignStep } from "@/features/design/DesignStep";
import { GenerateWorkspace, type WorkspaceView } from "@/features/generate/GenerateWorkspace";
import { OldProjects, type ProjectSummary } from "@/features/projects/OldProjects";

export type Step = "discover" | "design" | "plan" | "code" | "run" | "projects";

const STEPS: Array<{ id: Step; label: string }> = [
  { id: "discover", label: "Discover" },
  { id: "design", label: "Design" },
  { id: "plan", label: "Plan" },
  { id: "code", label: "Code" },
  { id: "run", label: "Run" },
  { id: "projects", label: "Old projects" },
];

const WORKSPACE_STEPS: Step[] = ["plan", "code", "run"];

function newProjectId(): string {
  return `p-${Date.now().toString(36)}`;
}

const noopSubscribe = () => () => {};

/**
 * The app frame: a header, a step list, and one panel per step. Panels stay mounted and are only
 * hidden, so a running job or a half-filled form survives a step change. A new project remounts them.
 */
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
  const [step, setStep] = useState<Step>("discover");
  // The id is made in the browser only, so the server render never reads the clock.
  // The project id comes from the URL, so a reload reopens the same project. A new one is made only when the URL has none.
  const [projectId, setProjectId] = useState(() => {
    if (typeof window === "undefined") return "";
    return projectIdFromSearch(window.location.search) ?? newProjectId();
  });

  useEffect(() => {
    if (!mounted || !projectId) return;
    if (projectIdFromSearch(window.location.search) === projectId) return;
    window.history.replaceState(null, "", hrefWithProject(window.location.href, projectId));
  }, [mounted, projectId]);

  if (!mounted) return null;

  if (!session) {
    return <LoginForm onSignedIn={setSession} />;
  }

  const workspaceView: WorkspaceView = WORKSPACE_STEPS.includes(step) ? (step as WorkspaceView) : "plan";

  return (
    <div className="flex h-dvh flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 bg-white/90 px-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-600 text-sm font-bold text-white">A</span>
          <span className="font-semibold tracking-tight">Architect</span>
          <span className="hidden truncate font-mono text-xs text-zinc-500 sm:inline">{projectId}</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-zinc-500 md:inline">{session.email}</span>
          <button
            type="button"
            onClick={() => {
              signOut();
              setSession(null);
            }}
            className="rounded-md border border-zinc-300 px-3 py-1 text-xs font-medium transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav aria-label="Steps" className="hidden w-52 shrink-0 flex-col gap-1 border-r border-zinc-200 bg-white p-3 md:flex dark:border-zinc-800 dark:bg-zinc-950">
          {STEPS.map((s, i) => {
            const active = s.id === step;
            return (
              <button
                key={s.id}
                type="button"
                aria-current={active ? "step" : undefined}
                onClick={() => setStep(s.id)}
                className={[
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition",
                  active
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800",
                ].join(" ")}
              >
                <span className="w-5 font-mono text-xs opacity-70">{i + 1}</span>
                {s.label}
              </button>
            );
          })}
        </nav>

        <main className="min-w-0 flex-1 overflow-auto">
          <div role="tablist" aria-label="Steps" className="flex gap-1 overflow-x-auto border-b border-zinc-200 bg-white px-3 py-2 md:hidden dark:border-zinc-800 dark:bg-zinc-950">
            {STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={s.id === step}
                onClick={() => setStep(s.id)}
                className={[
                  "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition",
                  s.id === step ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "text-zinc-600 dark:text-zinc-400",
                ].join(" ")}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="mx-auto max-w-6xl p-4 md:p-8">
            <div hidden={step !== "discover"}>
              <DiscoverWizard
                key={projectId}
                token={session.idToken}
                projectId={projectId}
                onNewProject={() => {
                  setProjectId(newProjectId());
                  setStep("discover");
                }}
                onContinue={() => setStep("design")}
              />
            </div>
            <div hidden={step !== "design"}>
              <DesignStep key={projectId} token={session.idToken} projectId={projectId} />
            </div>
            <div hidden={step !== "projects"}>
              <OldProjects
                token={session.idToken}
                onOpen={(project: ProjectSummary) => {
                  setProjectId(project.id);
                  setStep(project.hasCode ? "code" : project.specApproved ? "design" : "discover");
                }}
              />
            </div>
            <div hidden={!WORKSPACE_STEPS.includes(step)}>
              <GenerateWorkspace
                key={projectId}
                token={session.idToken}
                projectId={projectId}
                view={workspaceView}
                onNavigate={setStep}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
