import type { ProjectSummary } from "@architect/shared";
import { ProjectsDashboard } from "@/features/dashboard/ProjectsDashboard";

// No backend endpoint exists yet (see packages/shared). Until the contract
// is agreed, the dashboard renders its empty state rather than mock data.
const projects: ProjectSummary[] = [];

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-2xl font-bold">Architect</h1>
      <div className="mt-6">
        <ProjectsDashboard projects={projects} />
      </div>
    </main>
  );
}
