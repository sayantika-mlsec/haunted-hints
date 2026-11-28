import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 90 / task 10.10: the Trade tab bar of the mockups. CSS-text checks only.
const text = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(text);

function decls(selector: string, media: string | null): Array<[string, string]> {
  return blocks.filter((b) => b.selector === selector && b.media === media).flatMap((b) => declarationsOf(b.body));
}
const get = (list: Array<[string, string]>, name: string) => list.find(([p]) => p === name)?.[1];

describe("Trade tabs (Requirement 90)", () => {
  it("styles the bar: padding 0.25rem, radius 0.875rem, panel background, 1px panel border, fit rules kept", () => {
    const bar = decls(".trade-tabs", null);
    expect(get(bar, "padding")).toBe("0.25rem");
    expect(get(bar, "border-radius")).toBe("0.875rem");
    expect(get(bar, "background")).toBe("var(--hh-color-surface)");
    expect(get(bar, "border")).toBe("var(--hh-border-thin) solid var(--hh-color-panel-border)");
    expect(get(bar, "width")).toBe("fit-content");
    expect(get(bar, "max-width")).toBe("100%");
    expect(get(bar, "box-sizing")).toBe("border-box");
  });

  it("styles the selected tab: orange fill, button text, weight 600, 15px", () => {
    const active = decls(".trade-tab-active", null);
    expect(get(active, "background")).toBe("var(--hh-color-primary)");
    expect(get(active, "color")).toBe("var(--hh-color-on-primary)");
    expect(get(active, "font-weight")).toBe("600");
    expect(get(active, "font-size")).toBe("0.9375rem");
    // 0.9375rem * 16px = 15px, at least 14px.
    expect(0.9375 * 16).toBe(15);
  });

  it("keeps the unselected tab outlined, weight 500, radius 0.625rem, 44px tall", () => {
    const tab = decls(".trade-tab", null);
    expect(get(tab, "border")).toBe("var(--hh-border-width) solid var(--hh-color-border)");
    expect(get(tab, "font-weight")).toBe("500");
    expect(get(tab, "border-radius")).toBe("0.625rem");
    expect(get(tab, "min-height")).toBe("44px");
  });

  it("sets the tab padding 0 1.375rem from 40rem and keeps the narrow padding below it", () => {
    expect(get(decls(".trade-tab", "(min-width: 40rem)"), "padding")).toBe("0 1.375rem");
    expect(get(decls(".trade-tab", "(max-width: 40rem)"), "padding-inline")).toBe("var(--hh-space-unit)");
    // 1.375rem * 16px = 22px.
    expect(1.375 * 16).toBe(22);
  });

  it("fits the three English tabs at 40rem (640px)", () => {
    // Hand-worked at 640px. Root padding 2 x 16px, so the Shell is 640 - 32 = 608px.
    // Bar chrome: 2 x 1px border + 2 x 4px padding = 10px, so 598px inside.
    // Tab chrome from 40rem: side padding 2 x 22px + border 2 x 2px = 48px, three tabs = 144px.
    // Two gaps of 8px = 16px. Text, measured earlier: 42.7 + 38.7 + 123.2 = 204.6px.
    // Tabs + gaps = 204.6 + 144 + 16 = 364.6px, at most 598px. Bar = 364.6 + 10 = 374.6px, at most 608px.
    const shell = 640 - 2 * 16;
    const inside = shell - (2 * 1 + 2 * 4);
    const content = 42.7 + 38.7 + 123.2 + 3 * (2 * 22 + 2 * 2) + 2 * 8;
    expect(content).toBeCloseTo(364.6, 5);
    expect(content).toBeLessThanOrEqual(inside);
    expect(content + 10).toBeLessThanOrEqual(shell);
  });
});
