import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// The Finish box of learning mode is styled from the CSS text, because jsdom has no layout.
// Hand-worked: padding calc(0.5rem * 2) = 1rem = 16px on each side. At 360px the Card leaves about 320px,
// so the panel content is 320 - 2 x 16 - 2 x 2 = 284px wide. A long answer line wraps there (overflow-wrap) and never scrolls sideways.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);

function rule(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const block of blocks) {
    if (block.media === null && block.selector.split(",").map((s) => s.trim()).includes(selector)) {
      for (const [property, value] of declarationsOf(block.body)) out.set(property, value);
    }
  }
  return out;
}

describe("Finish box CSS", () => {
  it("is one bordered panel with padding", () => {
    const panel = rule(".trade-finish");
    expect(panel.get("border")).toBe("var(--hh-border-width) solid var(--hh-color-border)");
    expect(panel.get("padding")).toBe("calc(var(--hh-space-unit) * 2)");
    expect(panel.get("background")).toBe("var(--hh-color-surface)");
  });

  it("gives the title a distinct heading rule and a focus ring", () => {
    const heading = rule(".trade-finish h2");
    expect(heading.get("font-family")).toBe("var(--hh-font-family-heading)");
    expect(heading.get("color")).toBe("var(--hh-color-primary)");
    expect(Number.parseFloat(heading.get("font-size") ?? "0")).toBeGreaterThan(1);
    expect(rule(".trade-finish h2:focus-visible").get("outline")).toBe("3px solid var(--hh-color-focus-ring)");
  });

  it("puts one answer on each line", () => {
    expect(rule(".trade-finish-answers").get("list-style")).toBe("none");
    expect(rule(".trade-finish-answers li").get("display")).toBe("block");
  });

  it("wraps long text and never scrolls sideways", () => {
    expect(rule(".trade-finish").get("overflow-wrap")).toBe("anywhere");
    expect(rule(".trade-finish").get("max-width")).toBe("100%");
    expect(rule(".trade-finish-answers li").get("overflow-wrap")).toBe("anywhere");
  });

  it("uses only var(--hh-*) colours and no inline-style or hex values", () => {
    const selectors = [
      ".trade-finish",
      ".trade-finish h2",
      ".trade-finish h2:focus-visible",
      ".trade-finish h3",
      ".trade-finish-answers",
      ".trade-finish-answers li",
      ".trade-finish-prompt",
      ".trade-finish-answer",
      ".trade-finish-unit",
    ];
    for (const selector of selectors) {
      const map = rule(selector);
      expect(map.size).toBeGreaterThan(0);
      for (const [property, value] of map) {
        expect(value).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
        if (/^(color|background|border-color)$/.test(property)) expect(value).toMatch(/^var\(--hh-[a-z-]+\)$/);
      }
    }
  });
});
