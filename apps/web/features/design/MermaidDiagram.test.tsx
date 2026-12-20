import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const renderMock = vi.fn();
vi.mock("mermaid", () => ({
  default: { initialize: vi.fn(), render: (...args: unknown[]) => renderMock(...args) },
}));

import { MermaidDiagram } from "./MermaidDiagram";

describe("MermaidDiagram", () => {
  it("draws the SVG that Mermaid returns", async () => {
    renderMock.mockResolvedValue({ svg: "<svg><title>ok</title></svg>" });
    render(<MermaidDiagram source="flowchart LR; A-->B" />);
    expect(await screen.findByRole("img", { name: "Architecture diagram" })).toBeInTheDocument();
    expect(renderMock).toHaveBeenCalledWith(expect.stringMatching(/^mmd-/), "flowchart LR; A-->B");
  });

  it("keeps the source visible when the diagram does not parse", async () => {
    renderMock.mockRejectedValue(new Error("Parse error on line 1"));
    render(<MermaidDiagram source="not a diagram" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Parse error on line 1");
    expect(screen.getByText("not a diagram")).toBeInTheDocument();
  });
});
