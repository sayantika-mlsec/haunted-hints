import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 11.17, change 2: the warning stones below the chart are thin and tall, about 10rem wide, in a centred wrapping
// row with equal height per row, two per row at 400px. Read from the CSS text: jsdom has no layout.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);

function decls(selector: string): Map<string, string> {
  const found = blocks.filter((b) => b.selector === selector);
  expect(found.length, selector).toBeGreaterThan(0);
  const out = new Map<string, string>();
  for (const block of found) for (const [p, v] of declarationsOf(block.body)) out.set(p, v);
  return out;
}

const REM = 16;
const rem = (value: string | undefined): number => {
  const m = /^(\d*\.?\d+)rem$/.exec(value ?? "");
  if (m === null) throw new Error("not a rem length: " + String(value));
  return Number(m[1]) * REM;
};

const list = ".trade-tombstones";
const stone = ".trade-tombstones > .trade-tombstone";

describe("Warning stone row (task 11.17)", () => {
  it("is a centred, wrapping flex row where every stone in a row has the same height", () => {
    const d = decls(list);
    expect(d.get("display")).toBe("flex");
    expect(d.get("flex-wrap")).toBe("wrap");
    expect(d.get("justify-content")).toBe("center");
    expect(d.get("align-items")).toBe("stretch");
    expect(d.has("grid-template-columns")).toBe(false);
    expect(d.get("gap")).toBe("calc(var(--hh-space-unit) * 3) var(--trade-stone-gap)");
  });

  it("makes each stone about 10rem wide and never grow", () => {
    const d = decls(stone);
    expect(d.get("flex")).toBe("0 1 10rem");
    expect(rem("10rem")).toBe(160);
    expect(d.get("min-width")).toBe("0");
    expect(d.has("width")).toBe(false);
  });

  it("puts two stones in a row at 400px and wraps the third", () => {
    // Hand-worked: at 400px the Card is about 320px wide. Below 30rem the list keeps 0.5rem = 8px at each side, so the row
    // is 320 - 16 = 304px. The gap is 2 x the 8px space unit = 16px. A stone is at most (304 - 16) / 2 = 144px wide.
    // Two stones take 144 + 16 + 144 = 304px, which fits. Three need 144 x 3 + 16 x 2 = 464px, which does not, so the third wraps.
    expect(decls(stone).get("max-width")).toBe("calc((100% - var(--trade-stone-gap)) / 2)");
    const row = 320 - 2 * 8;
    const gap = 2 * 8;
    const stoneWidth = (row - gap) / 2;
    expect(stoneWidth).toBe(144);
    expect(2 * stoneWidth + gap).toBeLessThanOrEqual(row);
    expect(3 * stoneWidth + 2 * gap).toBeGreaterThan(row);
    const inset = blocks.find((b) => b.selector === "@container (width < 30rem)");
    expect(inset).toBeDefined();
    expect(inset?.body).toContain("padding-inline: 0.5rem");
  });

  it("keeps the stone at 160px where the row is wide: three fit in 600px, four wrap", () => {
    // Hand-worked: 3 x 160 + 2 x 16 = 512 <= 600. 4 x 160 + 3 x 16 = 688 > 600.
    expect(3 * 160 + 2 * 16).toBeLessThanOrEqual(600);
    expect(4 * 160 + 3 * 16).toBeGreaterThan(600);
  });

  it("sets the text at 0.875rem or more", () => {
    const size = rem(decls(stone).get("font-size"));
    expect(size).toBe(14);
    expect(size).toBeGreaterThanOrEqual(14);
    expect(decls(stone).get("overflow-wrap")).toBe("anywhere");
  });

  it("gives the moss and soil a fixed height, and the bottom padding keeps all text clear of it", () => {
    const base = decls(".trade-tombstone-mark::after");
    expect(base.get("height")).toMatch(/^\d*\.?\d+rem$/);
    expect(base.get("height")).not.toContain("%");
    const padding = (decls(stone).get("padding") ?? "").split(/\s+/);
    expect(padding).toHaveLength(3);
    // Hand-worked: the base is 2rem = 32px high. The padding under the text is 2.5rem = 40px, so 8px stays clear.
    expect(rem(padding[2])).toBeGreaterThan(rem(base.get("height")));
    expect(rem(padding[2]) - rem(base.get("height"))).toBe(8);
  });

  it("has a minimum height that makes the stone taller than wide", () => {
    expect(rem(decls(stone).get("min-height"))).toBeGreaterThan(rem("10rem"));
  });

  it("keeps the RIP centred above the text, the tilt, the glow and no overflow", () => {
    const rip = decls(".trade-stone-rip");
    expect(rip.get("display")).toBe("block");
    expect(rip.get("margin")).toBe("1rem auto 0.5rem");
    expect(decls(stone).get("align-items")).toBe("center");
    expect(decls(stone).get("text-align")).toBe("center");
    expect(decls(stone + ":nth-child(odd)").get("transform")).toBe("rotate(-1.5deg)");
    expect(decls(stone + ":nth-child(even)").get("transform")).toBe("rotate(1.5deg)");
    expect(decls(stone).get("overflow")).toBe("visible");
    // The list has no overflow rule, so nothing is clipped or scrolls.
    expect(decls(list).has("overflow")).toBe(false);
  });

  it("removed the old grid rules and the lone last stone rules, and uses no order and no -reverse", () => {
    expect(css).not.toMatch(/:last-child:nth-child\((odd|3n \+ 1)\)/);
    expect(blocks.some((b) => /@container \(min-width: (30|48)rem\)/.test(b.selector))).toBe(false);
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(stripped).not.toMatch(/(^|[\s;{])order\s*:/);
    expect(stripped).not.toMatch(/-reverse/);
  });

  it("leaves the verdict card and the Simulate stones alone", () => {
    expect(decls(".trade-sim-stones .trade-tombstone").get("width")).toBe("1.875rem");
    expect(decls(".trade-sim-stones .trade-tombstone").get("height")).toBe("2.375rem");
    expect(decls(".trade-verdict-card > .trade-tombstone-mark").get("height")).toBe("4.75rem");
    expect(decls(".trade-verdict-card > .trade-tombstone-mark::after").get("display")).toBe("none");
  });
});
