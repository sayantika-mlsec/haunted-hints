import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const path = fileURLToPath(new URL("../../apps/trade-checker/ui/trade-checker.css", import.meta.url));
const css = readFileSync(path, "utf8");
const block = css.slice(css.indexOf("/* Streak histogram"), css.indexOf(".trade-sim-stones-more {"));

/** Declarations of the one rule whose selector is exactly `selector`, inside the histogram block. */
function rule(selector: string): string {
  const start = block.indexOf(`\n${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return block.slice(start, block.indexOf("}", start));
}

describe("streak histogram bar fills (Requirement 117.2 to 117.4)", () => {
  it("fills a plain bar #8d80a8, the most common bar orange and a bad-luck bar with the wrong colour", () => {
    // Plain bar: the literal. Top bar: the primary token, which the Trade sheet sets to orange #ff9a3c.
    // Bad bar: the wrong token. The bad rule comes after the top rule, so a bar with both classes is wrong-coloured.
    expect(rule(".trade-histogram-bar")).toMatch(/fill:\s*#8d80a8;/);
    expect(rule(".trade-histogram-bar-top")).toMatch(/fill:\s*var\(--hh-color-primary\);/);
    expect(rule(".trade-histogram-bar-bad")).toMatch(/fill:\s*var\(--hh-color-wrong\);/);
    expect(css).toMatch(/--hh-color-primary:\s*#ff9a3c;/);
    expect(block.indexOf(".trade-histogram-bar-bad {")).toBeGreaterThan(block.indexOf(".trade-histogram-bar-top {"));
  });

  it("draws the axis line #3a2f52 and has no animation, transition or keyframes", () => {
    expect(rule(".trade-histogram-base")).toMatch(/stroke:\s*#3a2f52;/);
    expect(block).not.toMatch(/animation|transition|@keyframes/);
  });
});
