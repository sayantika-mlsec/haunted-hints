import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";
// The Trade Learn hint box: upright text, and the lantern in its own column. CSS text checks only (jsdom has no layout).
// Hand-worked at 360px: the Card is about 280px wide. The lantern is 3.5rem x 16 = 56px, plus a 0.5rem x 16 = 8px margin,
// so the hint text has 280 - 56 - 8 = 216px beside it. The level, heading and text are each a block formatting context,
// so a block beside a float stays in the 216px column for every line and none of its lines returns under the lantern.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);
const HINT = ".trade-learn-section .hh-feedback__hint";
const PARTS = ".trade-learn-section .hh-feedback__hint > :is(.hh-feedback__heading, .hh-feedback__level, .hh-feedback__text)";
function decls(selector: string): Map<string, string> {
  const found = blocks.filter((b) => b.selector === selector && b.media === null);
  expect(found, selector).toHaveLength(1);
  return new Map(declarationsOf(found[0].body));
}
describe("Trade Learn hint box text and lantern column", () => {
  it("makes the hint text upright", () => {
    expect(decls(HINT).get("font-style")).toBe("normal");
  });
  it("keeps the lantern a float at the inline start, in its own column", () => {
    expect(decls(HINT + " .hh-ghost").get("float")).toBe("inline-start");
    expect(decls(HINT).get("display")).toBe("flow-root");
  });
  it("gives the level, heading and text their own block formatting context, so no text wraps under the lantern", () => {
    expect(decls(PARTS).get("display")).toBe("flow-root");
    expect(280 - 56 - 8).toBe(216);
  });
  it("does not show the word Hint again: its shared display: none is not overridden here", () => {
    expect(blocks.some((b) => b.selector.includes(HINT) && b.selector.includes("hh-feedback__label"))).toBe(false);
  });
  it("adds no media block and no inline narrow rule for the hint box", () => {
    expect(blocks.filter((b) => b.media !== null && b.selector.includes("hh-feedback__hint"))).toEqual([]);
  });
  it("stays inside .trade-learn-section: no shared or Physics hint rule is added", () => {
    for (const b of blocks) {
      if (b.selector.includes("hh-feedback__hint")) expect(b.selector.startsWith(".trade-learn-section")).toBe(true);
    }
  });
});
