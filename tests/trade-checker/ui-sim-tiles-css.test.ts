import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 116.5: the Simulate tiles share the Check tile rules by class, and the named figures use the wrong text token.
// Hand-worked: the shared rule lists the Check class and the Simulate class in one selector list, so the Simulate tile gets
// the same padding (1rem = 16px) and figure size (1.875rem = 30px) as the Check tile without a second copy of the values.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css).filter((b) => b.media === null);

const lists = (selector: string): string[][] =>
  blocks.map((b) => b.selector.split(",").map((s) => s.trim())).filter((list) => list.includes(selector));

function declared(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks) {
    if (!b.selector.split(",").map((s) => s.trim()).includes(selector)) continue;
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("Simulate tiles (Requirement 116)", () => {
  it.each([
    [".trade-tiles", ".trade-sim-tiles"],
    [".trade-tile", ".trade-sim-tile"],
    [".trade-tile-title", ".trade-sim-tile-title"],
    [".trade-tile-value", ".trade-sim-tile-value"],
    [".trade-tile-note", ".trade-sim-tile-note"],
  ])("%s and %s sit in one shared rule", (check, sim) => {
    expect(lists(check).some((list) => list.includes(sim))).toBe(true);
  });

  it("the Simulate tile gets the Check tile values through the shared rules", () => {
    expect(declared(".trade-sim-tiles").get("grid-template-columns")).toBe("repeat(auto-fit, minmax(10.625rem, 1fr))");
    expect(declared(".trade-sim-tile").get("padding")).toBe("1rem");
    expect(declared(".trade-sim-tile").get("border-radius")).toBe("var(--hh-radius-tile)");
    expect(declared(".trade-sim-tile-value").get("font-size")).toBe("1.875rem");
    expect(declared(".trade-sim-tile-value").get("white-space")).toBe("nowrap");
    expect(declared(".trade-sim-tile-note").get("color")).toBe("var(--hh-color-faint)");
  });

  it.each([".trade-sim-tile-high", ".trade-sim-tile-loss", ".trade-sim-tile-percent"])(
    "%s figure uses the wrong text token",
    (tile) => {
      expect(declared(`${tile} .trade-sim-tile-value`).get("color")).toBe("var(--hh-color-wrong-text)");
    },
  );

  it("the typical-streak figure keeps the default text colour", () => {
    expect(declared(".trade-sim-tile-median .trade-sim-tile-value").has("color")).toBe(false);
  });
});
