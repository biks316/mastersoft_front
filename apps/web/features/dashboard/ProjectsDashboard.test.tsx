import { render, screen, within } from "@testing-library/react";
import type { ProjectSummary } from "@architect/shared";
import { describe, expect, it } from "vitest";
import { ProjectsDashboard } from "./ProjectsDashboard";

// Test-only fixture: not real data.
const fixture: ProjectSummary[] = [
  {
    id: "p_test_1",
    name: "Test project",
    currentStep: "design",
    environments: [
      { name: "dev", status: "healthy" },
      { name: "prod", status: "not_deployed" },
    ],
    updatedAt: "2026-12-19T10:00:00.000Z",
  },
];

describe("ProjectsDashboard", () => {
  it("shows the empty state when there are no projects", () => {
    render(<ProjectsDashboard projects={[]} />);
    expect(screen.getByRole("heading", { name: "No projects yet" })).toBeInTheDocument();
  });

  it("lists each project with its step and environment badges", () => {
    render(<ProjectsDashboard projects={fixture} />);
    expect(screen.getByText("Test project")).toBeInTheDocument();
    expect(screen.getByText("design")).toBeInTheDocument();
    const envs = screen.getByRole("list", { name: "Test project environments" });
    expect(within(envs).getByText("dev: Healthy")).toBeInTheDocument();
    expect(within(envs).getByText("prod: Not deployed")).toBeInTheDocument();
  });
});
