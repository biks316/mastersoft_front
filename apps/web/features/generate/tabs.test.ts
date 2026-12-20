import { describe, expect, it } from "vitest";
import { closeTab, NO_TABS, openTab } from "./tabs";

describe("editor tabs", () => {
  it("opens a file once and makes it active", () => {
    let tabs = openTab(NO_TABS, "a.ts");
    tabs = openTab(tabs, "b.ts");
    tabs = openTab(tabs, "a.ts");
    expect(tabs).toEqual({ open: ["a.ts", "b.ts"], active: "a.ts" });
  });

  it("closing the active tab activates its right neighbour, then the left one", () => {
    const tabs = { open: ["a.ts", "b.ts", "c.ts"], active: "b.ts" };
    expect(closeTab(tabs, "b.ts")).toEqual({ open: ["a.ts", "c.ts"], active: "c.ts" });
    expect(closeTab({ open: ["a.ts", "b.ts"], active: "b.ts" }, "b.ts")).toEqual({ open: ["a.ts"], active: "a.ts" });
    expect(closeTab({ open: ["a.ts"], active: "a.ts" }, "a.ts")).toEqual({ open: [], active: null });
  });

  it("closing another tab keeps the active one", () => {
    const tabs = { open: ["a.ts", "b.ts"], active: "b.ts" };
    expect(closeTab(tabs, "a.ts")).toEqual({ open: ["b.ts"], active: "b.ts" });
  });
});
