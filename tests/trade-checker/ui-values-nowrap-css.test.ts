import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("apps/trade-checker/ui/trade-checker.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Every rule block whose selector list contains the selector exactly. */
function blocksFor(selector: string): string[] {
  const found: string[] = [];
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = match[1].split(",").map((s) => s.trim());
    if (selectors.includes(selector)) {
      found.push(match[2]);
    }
  }
  return found;
}

const noWrap = (selector: string): boolean => blocksFor(selector).some((body) => /white-space:\s*nowrap/.test(body));

describe("Trade_UI values never split across lines (CSS text)", () => {
  // Money: a sign, symbol and number sit in .trade-value; the output, tile, Simulate fact and tile values hold the whole value.
  it.each([".trade-value", ".trade-output-row dd", ".trade-tile-value", ".trade-sim-fact-value"])(
    "keeps the money value element %s on one line",
    (selector) => {
      expect(noWrap(selector)).toBe(true);
    },
  );

  // Percent: the Simulate percent tile value and the break-even win rate (inside .trade-value).
  it.each([".trade-sim-tile-value", ".trade-value"])("keeps the percent value element %s on one line", (selector) => {
    expect(noWrap(selector)).toBe(true);
  });

  // R: the Checks list value "2.5R / 2R" is one element.
  it("keeps the R value element .trade-check-value on one line", () => {
    expect(noWrap(".trade-check-value")).toBe(true);
  });

  it("does not force sentences or labels onto one line", () => {
    for (const selector of [".trade-tile-note", ".trade-edge-value", ".trade-break-even-price", ".trade-sim-tile-note"]) {
      expect(noWrap(selector)).toBe(false);
    }
  });
});
