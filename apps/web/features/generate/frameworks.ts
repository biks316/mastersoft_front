// The frameworks a project can be generated for. Mirrors the server's list (backend generation/frameworks.ts).

export interface FrameworkChoice {
  id: string;
  label: string;
  /** Why someone would pick it. Shown under the name. */
  hint: string;
  /** Whether the sandbox can run it. Others are generated and saved, not run. */
  runnable: boolean;
  recommended?: boolean;
}

export const FRAMEWORK_CHOICES: readonly FrameworkChoice[] = [
  { id: "flask", label: "Flask", hint: "Small Python API or web service. Recommended for most projects.", runnable: true, recommended: true },
  { id: "fastapi", label: "FastAPI", hint: "Python API with typed request validation and automatic docs.", runnable: true },
  { id: "django", label: "Django", hint: "Python app with admin, ORM and login built in.", runnable: true },
  { id: "spring-boot-maven", label: "Spring Boot (Maven)", hint: "Java service from start.spring.io. Saved, not run yet.", runnable: false },
  { id: "spring-boot-gradle", label: "Spring Boot (Gradle)", hint: "Java service from start.spring.io, built with Gradle. Saved, not run yet.", runnable: false },
  { id: "express", label: "Express (Node.js)", hint: "Node.js web API. Saved, not run yet.", runnable: false },
];

export function frameworkLabel(id: string | null): string {
  return FRAMEWORK_CHOICES.find((f) => f.id === id)?.label ?? "No framework";
}
