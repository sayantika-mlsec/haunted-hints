// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { translate } from "skeleton";
import { readFileSync } from "node:fs";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { Tabs } from "../../apps/trade-checker/ui/tabs";

afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

describe("Tabs", () => {
  it("shows three native buttons as tabs in a labelled tablist", () => {
    render(<Tabs active="check" onSelect={vi.fn()} t={t} />);
    const group = screen.getByRole("tablist", { name: "Views" });
    const buttons = Array.from(group.querySelectorAll("button"));
    expect(buttons.map((b) => b.textContent)).toEqual(["Check", "Learn", "Simulate streaks"]);
  });

  it("sets aria-selected on the active tab only", () => {
    render(<Tabs active="learn" onSelect={vi.fn()} t={t} />);
    const selected = screen.getAllByRole("tab").map((b) => b.getAttribute("aria-selected"));
    expect(selected).toEqual(["false", "true", "false"]);
  });

  it("marks the active tab by a class that carries weight and a filled background", () => {
    render(<Tabs active="simulate" onSelect={vi.fn()} t={t} />);
    const active = screen.getByRole("tab", { name: "Simulate streaks" });
    expect(active.className).toContain("trade-tab-active");
    const css = readFileSync("apps/trade-checker/ui/trade-checker.css", "utf8");
    const rule = /\.trade-tab-active\s*\{([^}]*)\}/.exec(css);
    expect(rule?.[1]).toMatch(/font-weight\s*:\s*bold/);
    expect(rule?.[1]).toMatch(/background(-color)?\s*:/);
    const base = /\.trade-tab\s*\{([^}]*)\}/.exec(css);
    expect(base?.[1]).toMatch(/min-height\s*:\s*44px/);
  });

  it("calls onSelect with the tab id", () => {
    const onSelect = vi.fn();
    render(<Tabs active="check" onSelect={onSelect} t={t} />);
    fireEvent.click(screen.getByRole("tab", { name: "Learn" }));
    expect(onSelect).toHaveBeenCalledWith("learn");
  });
});
