import type { EnvironmentStatus } from "@architect/shared";

export type BadgeTone = "neutral" | "good" | "warn" | "bad" | "busy";

export interface EnvBadge {
  label: string;
  tone: BadgeTone;
}

/** Maps a shared environment status to a display label and colour tone. */
export function envBadge(status: EnvironmentStatus): EnvBadge {
  switch (status) {
    case "healthy":
      return { label: "Healthy", tone: "good" };
    case "degraded":
      return { label: "Degraded", tone: "warn" };
    case "failed":
      return { label: "Failed", tone: "bad" };
    case "deploying":
      return { label: "Deploying", tone: "busy" };
    case "not_deployed":
      return { label: "Not deployed", tone: "neutral" };
  }
}
