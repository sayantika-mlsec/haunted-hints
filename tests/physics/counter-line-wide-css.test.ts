import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 10.62 (Requirement 130): at wide width the counter and step position sit at the left, and the tries text and
// candles at the right, of one line. jsdom has no layout, so the CSS text is read and the arithmetic is checked here.
//
// Hand-worked, Card content width (the container query tests the content box of .hh-shell__card):
//   1440px: shell = min(1376, 1440 - 2 x 32) = 1376. Stage basis 560 (35rem) + gap 24 + Card basis 420 (26.25rem) = 1004.
//     Free space = 1376 - 1004 = 372, shared 1 : 1, so the Card = 420 + 186 = 606.
//     Content = 606 - 2 x 1 (border) - 2 x 28 (padding 1.75rem) = 548px.
//   400px: shell = 400 - 2 x 16 = 368. The two panels do not fit on one row (1004 > 368), so they wrap and the Card = 368.
//     Content = 368 - 2 - 56 = 310px.
//
// Hand-worked, widths measured in a real browser (Edge, 16px root, system fonts, Western digits), in px:
//   counter 110.19 (English) or 64.48 (Bengali), step position 67.81 or 62.95, tries text 146.45 or 131.47.
//   Candles are 1.375rem = 22px with an 8px gap (0.5rem): 5 candles = 5 x 22 + 4 x 8 = 142, 8 candles = 8 x 22 + 7 x 8 = 232.
//   Three column gaps of 10px sit between the four items = 30.
//   English, 5 candles: 110.19 + 67.81 + 146.45 + 142 + 30 = 496.45.
//   English, 8 candles: 110.19 + 67.81 + 146.45 + 232 + 30 = 586.45.
//   Bengali, 5 candles: 64.48 + 62.95 + 131.47 + 142 + 30 = 430.90.
//   Bengali, 8 candles: 64.48 + 62.95 + 131.47 + 232 + 30 = 520.90.
//   Threshold 33rem = 528px: 548 >= 528 (one line at 1440px), 310 < 528 (wraps at 400px).
//   At 1440px (548px): Bengali 8 candles (520.90) fits one line. English 8 candles (586.45) does not fit, so the
//   candles wrap to a second line. English with 5 candles (496.45) fits.

const css = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const shell = cssBlocks(readTextFile("../../skeleton/shell.css", import.meta.url));
const physics = cssBlocks(css);

function declarations(blocks: ReturnType<typeof cssBlocks>, selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.selector === selector && x.media === null)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

const REM = 16;
const BUDGET = ".hh-physics-practise .hh-practise > .hh-budget";
const queries = physics.filter((b) => b.selector.startsWith("@container"));
const wide = queries.find((b) => /^@container \(min-width:\s*[\d.]+rem\)$/.test(b.selector));
const narrow = queries.find((b) => b.selector.includes("42rem"));
const wideRules = cssBlocks(wide?.body ?? "");
const thresholdPx = Number(/([\d.]+)rem/.exec(wide?.selector ?? "")?.[1]) * REM;

describe("parent layout the one line depends on", () => {
  test("the Card row is a wrapping flex row with a 10px column gap", () => {
    const row = declarations(physics, ".hh-physics-practise");
    expect(row.get("display")).toBe("flex");
    expect(row.get("flex-wrap")).toBe("wrap");
    expect(row.get("column-gap")).toBe("0.625rem");
  });

  test(".hh-practise gives its children to that row", () => {
    expect(declarations(physics, ".hh-physics-practise .hh-practise").get("display")).toBe("contents");
  });

  test("the tries text stays on one line, and the right group follows the left group", () => {
    const budget = declarations(physics, BUDGET);
    expect(budget.get("white-space")).toBe("nowrap");
    expect(budget.get("margin-inline-start")).toBe("auto");
  });

  test("the Card is the query container", () => {
    expect(declarations(physics, ".hh-shell__card").get("container-type")).toBe("inline-size");
  });

  test("the Shell body wraps its two panels, and the bases are 35rem and 26.25rem", () => {
    expect(declarations(shell, ".hh-shell__body").get("flex-wrap")).toBe("wrap");
    expect(declarations(shell, ".hh-shell__body").get("gap")).toBe("1.5rem");
    const bases = declarations(physics, ".hh-shell");
    expect(bases.get("--hh-stage-basis")).toBe("35rem");
    expect(bases.get("--hh-card-basis")).toBe("26.25rem");
    expect(declarations(shell, ".hh-shell__stage").get("flex")).toBe("1 1 var(--hh-stage-basis, 28rem)");
    expect(declarations(shell, ".hh-shell__card").get("flex")).toBe("var(--hh-card-grow, 1) 1 var(--hh-card-basis, 20rem)");
    expect(declarations(physics, ".hh-shell .hh-shell__card").get("--hh-panel-padding")).toBe("1.75rem");
  });
});

describe("existing 42rem block", () => {
  test("is still present and still adds the break item and clears the auto margin", () => {
    expect(narrow).toBeDefined();
    expect(narrow?.selector).toBe("@container (max-width: 42rem)");
    const inner = cssBlocks(narrow?.body ?? "");
    const brk = declarations(inner, ".hh-physics-practise::before");
    expect(brk.get("content")).toBe('""');
    expect(brk.get("flex")).toBe("0 0 100%");
    expect(declarations(inner, BUDGET).get("margin-inline-start")).toBe("0");
  });
});

describe("wide block", () => {
  test("exists, comes after the 42rem block and removes the break item", () => {
    expect(wide).toBeDefined();
    expect(physics.indexOf(wide!)).toBeGreaterThan(physics.indexOf(narrow!));
    expect(declarations(wideRules, ".hh-physics-practise::before").get("display")).toBe("none");
  });

  test("puts the tries text back at the right edge with the same selector as the 42rem block", () => {
    expect(declarations(wideRules, BUDGET).get("margin-inline-start")).toBe("auto");
  });

  test("adds no order and no reverse direction", () => {
    expect(wide?.body).not.toMatch(/(^|[\s;{])order\s*:/);
    expect(wide?.body).not.toContain("-reverse");
    expect(css).not.toContain("-reverse");
  });

  test("threshold 33rem = 528px: 548px at 1440px is at or above it, 310px at 400px is below it", () => {
    expect(thresholdPx).toBe(528);
    const shell1440 = Math.min(1376, 1440 - 2 * 32);
    const card1440 = 420 + (shell1440 - (560 + 24 + 420)) / 2;
    const content1440 = card1440 - 2 * 1 - 2 * 28;
    expect(content1440).toBe(548);
    const content400 = Math.min(1376, 400 - 2 * 16) - 2 * 1 - 2 * 28;
    expect(content400).toBe(310);
    expect(content1440).toBeGreaterThanOrEqual(thresholdPx);
    expect(content400).toBeLessThan(thresholdPx);
  });

  test("the measured line widths: Bengali with 8 candles fits at 1440px, English with 8 candles does not", () => {
    const gaps = 3 * 10;
    const candles = (n: number) => n * 22 + (n - 1) * 8;
    const en = (n: number) => 110.19 + 67.81 + 146.45 + candles(n) + gaps;
    const bn = (n: number) => 64.48 + 62.95 + 131.47 + candles(n) + gaps;
    expect(candles(8)).toBe(232);
    expect(candles(5)).toBe(142);
    expect(en(5)).toBeCloseTo(496.45, 2);
    expect(en(8)).toBeCloseTo(586.45, 2);
    expect(bn(5)).toBeCloseTo(430.9, 2);
    expect(bn(8)).toBeCloseTo(520.9, 2);
    expect(en(5)).toBeLessThanOrEqual(548);
    expect(bn(8)).toBeLessThanOrEqual(548);
    expect(en(8)).toBeGreaterThan(548);
    // The threshold 528px is above the Bengali 8 candle line (520.90), the widest line that fits.
    expect(bn(8)).toBeLessThanOrEqual(thresholdPx);
  });
});
