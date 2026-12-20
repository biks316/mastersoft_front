import { describe, expect, it } from "vitest";
import { adrToMarkdown, orderOptions, type DesignOption, type StoredAdr } from "./model";

const opt = (id: string): DesignOption => ({
  id,
  name: id,
  summary: "",
  services: [],
  mermaid: "",
  costRange: { dev: "", test: "", prod: "" },
  pros: [],
  cons: [],
  sloFit: [],
});

describe("orderOptions", () => {
  it("puts the recommended option first and keeps the others in order", () => {
    const ordered = orderOptions([opt("a"), opt("b"), opt("c")], "c");
    expect(ordered.map((o) => o.id)).toEqual(["c", "a", "b"]);
  });
});

describe("adrToMarkdown", () => {
  it("renders every section", () => {
    const adr: StoredAdr = {
      id: "adr-1",
      optionId: "serverless",
      title: "Use serverless",
      context: "Spiky load.",
      decision: "Use Lambda.",
      optionsConsidered: ["Serverless", "Containers"],
      consequences: ["Cold starts"],
    };
    const md = adrToMarkdown(adr);
    expect(md).toContain("# adr-1: Use serverless");
    expect(md).toContain("## Decision\nUse Lambda.");
    expect(md).toContain("- Containers");
    expect(md).toContain("- Cold starts");
  });
});
