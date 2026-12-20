// Types for the design step. These mirror the backend's design/options and design/adr responses.

export interface DesignOption {
  id: string;
  name: string;
  summary: string;
  services: string[];
  mermaid: string;
  costRange: { dev: string; test: string; prod: string };
  pros: string[];
  cons: string[];
  sloFit: string[];
}

export interface DesignOptionsResponse {
  options: DesignOption[];
  recommendedId: string;
  reason: string;
}

export interface StoredAdr {
  id: string;
  optionId: string;
  title: string;
  context: string;
  decision: string;
  optionsConsidered: string[];
  consequences: string[];
}

/** The recommended option first, then the rest in the order the model gave them. */
export function orderOptions(options: DesignOption[], recommendedId: string): DesignOption[] {
  const recommended = options.filter((o) => o.id === recommendedId);
  const rest = options.filter((o) => o.id !== recommendedId);
  return [...recommended, ...rest];
}

/** Markdown for an ADR, for copying into a repo or a ticket. */
export function adrToMarkdown(adr: StoredAdr): string {
  const bullets = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
  return [
    `# ${adr.id}: ${adr.title}`,
    "",
    "## Context",
    adr.context,
    "",
    "## Decision",
    adr.decision,
    "",
    "## Options considered",
    bullets(adr.optionsConsidered),
    "",
    "## Consequences",
    bullets(adr.consequences),
    "",
  ].join("\n");
}
