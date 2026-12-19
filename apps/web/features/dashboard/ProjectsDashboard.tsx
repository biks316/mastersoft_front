import type { ProjectSummary } from "@architect/shared";
import { envBadge, type BadgeTone } from "./env-badge";

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: "bg-zinc-200 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-100",
  good: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-100",
  warn: "bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100",
  bad: "bg-red-100 text-red-900 dark:bg-red-900 dark:text-red-100",
  busy: "bg-sky-100 text-sky-900 dark:bg-sky-900 dark:text-sky-100",
};

export interface ProjectsDashboardProps {
  projects: readonly ProjectSummary[];
}

/** Lists projects with their current step and dev/test/prod status badges. */
export function ProjectsDashboard({ projects }: ProjectsDashboardProps) {
  if (projects.length === 0) {
    return (
      <section aria-labelledby="projects-heading" className="rounded-lg border border-dashed p-8 text-center">
        <h2 id="projects-heading" className="text-lg font-semibold">No projects yet</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Create a project to start with Discover.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="projects-heading">
      <h2 id="projects-heading" className="text-lg font-semibold">Projects</h2>
      <ul className="mt-4 divide-y rounded-lg border">
        {projects.map((project) => (
          <li key={project.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-medium">{project.name}</p>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Current step: <span className="capitalize">{project.currentStep}</span>
              </p>
            </div>
            <ul aria-label={`${project.name} environments`} className="flex gap-2">
              {project.environments.map((env) => {
                const badge = envBadge(env.status);
                return (
                  <li
                    key={env.name}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE_CLASS[badge.tone]}`}
                  >
                    {env.name}: {badge.label}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
