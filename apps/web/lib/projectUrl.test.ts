import { describe, expect, it } from "vitest";
import { hrefWithProject, projectIdFromSearch } from "./projectUrl";

describe("project id in the URL", () => {
  it("reads a valid id and rejects anything else", () => {
    expect(projectIdFromSearch("?project=p-abc123")).toBe("p-abc123");
    expect(projectIdFromSearch("")).toBeNull();
    expect(projectIdFromSearch("?project=../../etc")).toBeNull();
    expect(projectIdFromSearch("?project=" + "x".repeat(101))).toBeNull();
  });

  it("sets the id and keeps other parameters", () => {
    expect(hrefWithProject("https://app.test/?tab=1", "p-1")).toBe("https://app.test/?tab=1&project=p-1");
    expect(hrefWithProject("https://app.test/?project=old", "p-2")).toBe("https://app.test/?project=p-2");
  });
});
