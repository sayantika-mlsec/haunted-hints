import { describe, expect, it } from "vitest";
import {
  CHART_BOTTOM,
  CHART_TOP,
  LABEL_HALF_BLOCK,
  MAX_LABEL_WIDTH,
  VIEW_HEIGHT,
  layoutChart,
  type ChartInput,
  type ChartLayout,
} from "../../apps/trade-checker/ui/price-chart-layout";

// The price chart labels. Target and break-even sit above their lines, buy and stop below.
// No line passes through any label (two-line labels included), no two labels overlap, and every label stays inside
// the 360 by 238 drawing, also when prices are very close. The cases come from a seeded generator, so a run is repeatable.

const EPS = 1e-9;
const LABEL_X = 112;
const VIEW_WIDTH = 360;

function makeRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** A line strictly inside a label block would cut through the text. A line on the block edge does not. */
function crossings(layout: ChartLayout): string[] {
  const found: string[] = [];
  for (const label of layout.levels) {
    for (const line of layout.levels) {
      if (line.y > label.labelTop + EPS && line.y < label.labelTop + label.labelHeight - EPS) {
        found.push(`${line.kind} line (y ${String(line.y)}) crosses the ${label.kind} label (${String(label.labelTop)} to ${String(label.labelTop + label.labelHeight)})`);
      }
    }
  }
  return found;
}

function overlaps(layout: ChartLayout): string[] {
  const found: string[] = [];
  const lv = layout.levels;
  for (let i = 0; i < lv.length; i++) {
    for (let j = i + 1; j < lv.length; j++) {
      const a = lv[i]!;
      const b = lv[j]!;
      const apart = a.labelTop + a.labelHeight <= b.labelTop + EPS || b.labelTop + b.labelHeight <= a.labelTop + EPS;
      if (!apart) found.push(`${a.kind} and ${b.kind} labels overlap`);
    }
  }
  return found;
}

function outside(layout: ChartLayout): string[] {
  return layout.levels
    .filter((l) => l.labelTop < -EPS || l.labelTop + l.labelHeight > VIEW_HEIGHT + EPS)
    .map((l) => `${l.kind} label leaves the drawing`);
}

function checkLayout(input: ChartInput): void {
  const layout = layoutChart(input);
  expect(layout, JSON.stringify(input)).not.toBeNull();
  const label = JSON.stringify(input);
  expect(crossings(layout!), label).toEqual([]);
  expect(overlaps(layout!), label).toEqual([]);
  expect(outside(layout!), label).toEqual([]);
}

function generated(count: number): ChartInput[] {
  const random = makeRandom(20240611);
  const out: ChartInput[] = [];
  // Fractions of the bar height for the buy line, from the ends to the middle.
  const ends = [0.0005, 0.002, 0.5, 0.998, 0.9995];
  for (let n = 0; n < count; n++) {
    const stop = 50 + random() * 200;
    const target = stop + 0.5 + random() * 40;
    const range = target - stop;
    const f = n % 3 === 0 ? ends[n % ends.length]! : 0.0005 + random() * 0.999;
    const buy = stop + range * f;
    const hasBreakEven = n % 7 !== 0;
    // The break-even is above the buy price, by a little or by a lot; above the target it is drawn on the target line.
    const g = n % 2 === 0 ? random() * 0.02 : random() * 1.4;
    const rawBreakEven = buy + (target - buy) * g;
    const breakEven = rawBreakEven > target ? target : rawBreakEven;
    const pick = (): number => (random() < 0.5 ? 1 : 2);
    out.push({
      target,
      stop,
      buy,
      breakEven,
      hasBreakEven,
      lines: { target: pick(), breakEven: pick(), buy: pick(), stop: pick() },
    });
  }
  return out;
}

describe("price chart labels", () => {
  it("keeps every line out of every label, labels apart and inside the drawing, for 3000 generated charts", () => {
    for (const input of generated(3000)) checkLayout(input);
  });

  it("holds for every combination of one-line and two-line labels on the mockup example", () => {
    // 2 x 2 x 2 x 2 = 16 combinations.
    for (let bits = 0; bits < 16; bits++) {
      const line = (k: number): number => ((bits >> k) % 2) + 1;
      checkLayout({
        target: 276.76,
        stop: 265.28,
        buy: 268.15,
        breakEven: 268.76,
        hasBreakEven: true,
        lines: { target: line(0), breakEven: line(1), buy: line(2), stop: line(3) },
      });
    }
  });

  it("holds when the prices are very close", () => {
    // Hand-worked: target 100.3, stop 100, range 0.3. A buy 0.0003 under the target sits 0.0003 / 0.3 x 166 = 0.166 units
    // under the target line, and a break-even clamped to the target sits on the target line.
    const cases: ChartInput[] = [
      { target: 100.3, stop: 100, buy: 100.2997, breakEven: 100.3, hasBreakEven: true, lines: { target: 2, breakEven: 2, buy: 2, stop: 2 } },
      { target: 100.3, stop: 100, buy: 100.0003, breakEven: 100.0004, hasBreakEven: true, lines: { target: 2, breakEven: 2, buy: 2, stop: 2 } },
      { target: 100.3, stop: 100, buy: 100.15, breakEven: 100.15, hasBreakEven: true, lines: { target: 2, breakEven: 2, buy: 2, stop: 2 } },
      { target: 100.3, stop: 100, buy: 100.15, breakEven: 100.3, hasBreakEven: true, lines: { target: 2, breakEven: 1, buy: 1, stop: 2 } },
      { target: 100.3, stop: 100, buy: 100.0003, breakEven: 100, hasBreakEven: true, lines: { target: 2, breakEven: 2, buy: 2, stop: 2 } },
    ];
    for (const input of cases) checkLayout(input);
  });

  it("keeps the label above its line for target and break-even and below for buy and stop when there is room", () => {
    const layout = layoutChart({
      target: 276.76,
      stop: 265.28,
      buy: 268.15,
      breakEven: 268.76,
      hasBreakEven: true,
      lines: { target: 2, breakEven: 1, buy: 1, stop: 2 },
    })!;
    for (const level of layout.levels) {
      const bottom = level.labelTop + level.labelHeight;
      if (level.kind === "target" || level.kind === "breakEven") expect(bottom, level.kind).toBeLessThanOrEqual(level.y + EPS);
      else expect(level.labelTop, level.kind).toBeGreaterThanOrEqual(level.y - EPS);
    }
  });

  it("puts the drawing numbers where the labels need them", () => {
    // Hand-worked: the text of a two-line target label ends 30.5 under its block top and must stay 7 above the line,
    // so the block top is at most the line - 37.5. The bar starts at 40, which leaves the block top at 2.5. The bar is
    // 166 high and ends at 40 + 166 = 206. A two-line stop label has its block top 3.5 under the line and ends 34 lower,
    // at 206 + 37.5 = 243.5, so the drawing is 246 high. Before: 36 (34 + 2), 202 and 238.
    expect(CHART_TOP).toBe(40);
    expect(CHART_BOTTOM).toBe(CHART_TOP + 166);
    expect(VIEW_HEIGHT).toBe(CHART_BOTTOM + 40);
    expect(VIEW_HEIGHT).toBe(246);
  });

  it("keeps the label text inside the width: the label column starts at 112 and a line is at most 248 wide", () => {
    // 112 + 248 = 360, the width of the drawing.
    expect(LABEL_X + MAX_LABEL_WIDTH).toBeLessThanOrEqual(VIEW_WIDTH);
    expect(2 * LABEL_HALF_BLOCK).toBe(2 * 9);
  });
});
