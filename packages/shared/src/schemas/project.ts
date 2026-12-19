import { z } from "zod";

/** The five steps every project moves through, in order. */
export const PROJECT_STEPS = ["discover", "design", "generate", "deploy", "observe"] as const;
export const ProjectStepSchema = z.enum(PROJECT_STEPS);
export type ProjectStep = z.infer<typeof ProjectStepSchema>;

export const ENVIRONMENTS = ["dev", "test", "prod"] as const;
export const EnvironmentNameSchema = z.enum(ENVIRONMENTS);
export type EnvironmentName = z.infer<typeof EnvironmentNameSchema>;

export const EnvironmentStatusSchema = z.enum([
  "not_deployed",
  "healthy",
  "degraded",
  "failed",
  "deploying",
]);
export type EnvironmentStatus = z.infer<typeof EnvironmentStatusSchema>;

export const ProjectSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(120),
  currentStep: ProjectStepSchema,
  environments: z.array(
    z.object({
      name: EnvironmentNameSchema,
      status: EnvironmentStatusSchema,
    }),
  ),
  updatedAt: z.string().datetime(),
});
export type ProjectSummary = z.infer<typeof ProjectSummarySchema>;
