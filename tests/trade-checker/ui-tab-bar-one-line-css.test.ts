import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 80 / task 9.54: the Trade tab bar on one line at 360px, tabs that look like buttons.
// CSS-text checks only: jsdom has no layout, so the width maths below is the evidence for one line.
const text = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(text);

function decls(selector: string, narrow: boolean): Array<[string, string]> {
  return blocks
    .filter((b) => b.selector === selector && (narrow ? b.media === "(max-width: 40rem)" : b.media === null))
    .flatMap((b) => declarationsOf(b.body));
}
const get = (list: Array<[string, string]>, name: string) => list.find(([p]) => p === name)?.[1];

describe("Trade tab bar at 360px (Requirement 80)", () => {
  it("fits three English tabs on one line by padding and gap alone", () => {
    // Hand-worked at 360px. Root padding 2 x 16px, Shell 328px, bar border 2 x 2px + padding 2 x 4px = 12px, so 316px inside.
    // Text at 16px in Segoe UI (measured): Check 42.7, Learn 38.7, Simulate streaks 123.2 bold = 204.6px.
    // Narrow tab chrome: side padding 2 x 8px + border 2 x 2px = 20px, three tabs = 60px, two gaps of 4px = 8px.
    // 204.6 + 60 + 8 = 272.6px, at most 316px. With a font 12% wider (Inter) 229 + 68 = 297px, still at most 316px.
    // Old values: side padding 2 x 16px, no border, gap 8px: 204.6 + 96 + 16 = 316.6px, which wraps.
    const tabs = decls(".trade-tab", true);
    const bar = decls(".trade-tabs", true);
    expect(get(tabs, "padding-inline")).toBe("var(--hh-space-unit)");
    expect(get(bar, "gap")).toBe("calc(var(--hh-space-unit) / 2)");
    // The font is not reduced: not in the narrow block and inherited in the base rule.
    expect(get(tabs, "font-size")).toBeUndefined();
    expect(get(decls(".trade-tab", false), "font")).toBe("inherit");
  });

  it("keeps the 14px text floor and the 44px height on the tabs", () => {
    const base = decls(".trade-tab", false);
    expect(get(base, "min-height")).toBe("44px");
    expect(get(base, "font-size")).toBeUndefined();
    for (const [prop, value] of [...base, ...decls(".trade-tab-active", false), ...decls(".trade-tab", true)]) {
      if (prop === "font-size") {
        const m = /^([\d.]+)(px|rem)$/.exec(value);
        expect(m).not.toBeNull();
        const px = Number(m?.[1]) * (m?.[2] === "rem" ? 16 : 1);
        expect(px).toBeGreaterThanOrEqual(14);
      }
    }
    // The narrow block does not lower the height.
    expect(get(decls(".trade-tab", true), "min-height")).toBeUndefined();
  });
});

describe("Trade tabs look like buttons (Requirement 80)", () => {
  it("gives the unselected tab no border, a transparent background and a text colour from a --hh token", () => {
    // Changed under Requirement 134.2 (task 11.1): the tab is no longer outlined or filled.
    const base = decls(".trade-tab", false);
    expect(get(base, "border")).toBe("0");
    expect(get(base, "background")).toBe("transparent");
    expect(get(base, "color")).toMatch(/^var\(--hh-[a-z-]+\)$/);
  });

  it("keeps the selected tab filled with the primary colour and weight 600", () => {
    const active = decls(".trade-tab-active", false);
    expect(get(active, "background")).toBe("var(--hh-color-primary)");
    expect(get(active, "color")).toBe("var(--hh-color-on-primary)");
    expect(get(active, "font-weight")).toBe("600");
    expect(get(decls(".trade-tab", false), "background")).not.toBe(get(active, "background"));
  });

  it("uses no order, no reverse, no colour literal and no pseudo-element content in the tab rules", () => {
    const tabRules = blocks.filter((b) => /^\.trade-tabs?\b/.test(b.selector));
    expect(tabRules.length).toBeGreaterThanOrEqual(4);
    for (const b of tabRules) {
      expect(b.selector).not.toMatch(/::?(before|after)/);
      for (const [prop, value] of declarationsOf(b.body)) {
        expect(prop).not.toBe("order");
        expect(prop).not.toBe("content");
        expect(value).not.toContain("-reverse");
        expect(value).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
      }
    }
  });
});
