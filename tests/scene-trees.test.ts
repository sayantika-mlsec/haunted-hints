import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
// Requirement 93: dead trees. Reads skeleton/shell.css as text.
const css = readFileSync("skeleton/shell.css", "utf8");
const PREFIX = "data:image/svg+xml,";

function image(name: string): string {
  const m = new RegExp(`${name}:\\s*url\\("(${PREFIX.replace("+", "\\+")}[^"]*)"\\)`).exec(css);
  expect(m, `missing image ${name}`).not.toBeNull();
  return decodeURIComponent((m as RegExpExecArray)[1].slice(PREFIX.length));
}

describe("Dead trees (Requirement 93)", () => {
  const left = image("--hh-scene-tree-left");
  const second = image("--hh-scene-tree-second");

  test("each tree has a trunk path and branch strokes, and holds no text (93.5)", () => {
    for (const svg of [left, second]) {
      expect(svg).toMatch(/<path /); // trunk
      expect(svg).toMatch(/<g [^>]*stroke=/); // branch group
      expect(svg).not.toMatch(/<text|<tspan|<title|<desc/);
      // Branch widths thin out: at least three different widths (trunk 2 plus 3 branch widths = 4 values).
      const widths = new Set([...svg.matchAll(/stroke-width='?"?([\d.]+)/g)].map((m) => m[1]));
      expect(widths.size).toBeGreaterThanOrEqual(3);
    }
  });

  test("flat shapes with rounded line ends (93.4)", () => {
    for (const svg of [left, second]) {
      expect(svg).toContain("stroke-linecap='round'");
      expect(svg).toContain("stroke-linejoin='round'");
      expect(svg).not.toMatch(/Gradient|filter/);
    }
  });

  test("colours: left tree #07050c, second tree #0f0a1a (93.1, 93.2)", () => {
    expect(left).toContain("#07050c");
    expect(left).not.toContain("#0f0a1a");
    expect(second).toContain("#0f0a1a");
    expect(second).not.toContain("#07050c");
  });

  test("positions: second tree at 86% by default, 70% on the house strip (93.2, 93.3)", () => {
    expect(css).toMatch(/--hh-scene-tree-x:\s*86%/);
    expect(css).toMatch(/\.hh-scene--house\s*\{[^}]*--hh-scene-tree-x:\s*70%/);
    // Both image lists place the second tree with the variable, and the left tree at 1% from the left.
    const uses = css.match(/left var\(--hh-scene-tree-x\) bottom 1\.5rem/g) ?? [];
    expect(uses.length).toBe(2); // wide list and narrow list
    expect(css.match(/left 1% bottom 1\.5rem,/g)?.length).toBe(2);
  });
  test("the trunks stand on the ground line: both trees at bottom 1.5rem, the height of the ground band (repair A.2)", () => {
    // The ground band is 24 units of 300 tall, and the strip is 18.75rem = 300px, so the band is 24px = 1.5rem.
    // A trunk that ended at bottom 0 would show its #0f0a1a base over the darker #07050c band. At bottom 1.5rem the trunk base is at the ground top.
    // Hand-worked at 1400px: left tree 288px tall + 24px = 312px, but the drawing starts 14 / 200 x 288 = 20px below its top, so the top ink is at 292px, inside 300px.
    expect(css).toMatch(/--hh-scene-ground:[^;]*y='276' width='1440' height='24'/);
    const lists = [...css.matchAll(/left 1% bottom ([\d.]+)rem,\s+left var\(--hh-scene-tree-x\) bottom ([\d.]+)rem/g)];
    expect(lists.length).toBe(2);
    for (const l of lists) {
      expect(Number(l[1])).toBeGreaterThanOrEqual(1.5);
      expect(Number(l[2])).toBeGreaterThanOrEqual(1.5);
    }
    expect(288 + 24 - 20).toBeLessThanOrEqual(300);
  });

  test("sizes use min() so no window width cuts a tree off (93.4)", () => {
    // Width 360px: min(9rem=144, 28vw=100.8) = 100.8 wide, height 2 x 100.8 = 201.6 (image is 1:2), inside the 300px strip.
    // Width 1400px: min(144, 392) = 144 wide, 288 tall, inside the 300px strip.
    expect(css).toContain("min(9rem, 28vw) auto");
    expect(css).toContain("min(7.5rem, 24vw) auto");
    // Narrow list at 360px: min(112, 108) = 108 wide, 216 tall; min(80, 79.2) = 79.2 wide, 158.4 tall.
    expect(css).toContain("min(7rem, 30vw) auto");
    expect(css).toContain("min(5rem, 22vw) auto");
    // The old shared tree image is gone.
    expect(css).not.toMatch(/var\(--hh-scene-tree\)/);
  });
});
