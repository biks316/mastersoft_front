import { describe, expect, it } from "vitest";
import { envBadge } from "./env-badge";

describe("envBadge", () => {
  it.each([
    ["healthy", "Healthy", "good"],
    ["degraded", "Degraded", "warn"],
    ["failed", "Failed", "bad"],
    ["deploying", "Deploying", "busy"],
    ["not_deployed", "Not deployed", "neutral"],
  ] as const)("maps %s to %s (%s)", (status, label, tone) => {
    expect(envBadge(status)).toEqual({ label, tone });
  });
});
