import { describe, expect, it } from "vitest";
import { ProjectSummarySchema } from "./project";

const valid = {
  id: "p_1",
  name: "Orders API",
  currentStep: "design",
  environments: [{ name: "dev", status: "healthy" }],
  updatedAt: "2026-12-19T10:00:00.000Z",
};

describe("ProjectSummarySchema", () => {
  it("accepts a well-formed project summary", () => {
    expect(ProjectSummarySchema.parse(valid)).toEqual(valid);
  });

  it("rejects an unknown step", () => {
    expect(ProjectSummarySchema.safeParse({ ...valid, currentStep: "ship" }).success).toBe(false);
  });

  it("rejects an unknown environment name", () => {
    const bad = { ...valid, environments: [{ name: "staging", status: "healthy" }] };
    expect(ProjectSummarySchema.safeParse(bad).success).toBe(false);
  });
});
