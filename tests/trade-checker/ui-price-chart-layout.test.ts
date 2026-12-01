import { describe, expect, it } from "vitest";
import { translate } from "skeleton";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import {
  estimateWidth,
  layoutChart,
  priceToY,
  splitLabel,
  VIEW_HEIGHT,
  type ChartInput,
} from "../../apps/trade-checker/ui/price-chart-layout";

// Requirement 138 criteria 5, 6, 11, 12 and 16.

const base: ChartInput = {
  target: 276.76,
  stop: 265.28,
  buy: 268.15,
  breakEven: 268.76,
  hasBreakEven: true,
  lines: { target: 1, breakEven: 1, buy: 1, stop: 1 },
};

describe("layoutChart worked example", () => {
  // The bar starts at y 36 (room for a two-line label above the target line) and the
  // target and break-even labels sit above their lines, the buy and stop labels below.
  // Range = 276.76 - 265.28 = 11.48.
  // Buy: (276.76 - 268.15) / 11.48 = 8.61 / 11.48 = 0.75, y = 36 + 0.75 * 166 = 160.5.
  // Break-even: 8.00 / 11.48 = 0.69686, y = 36 + 0.69686 * 166 = 151.68.
  // The lines are 160.5 - 151.68 = 8.82 apart, under one block (18), but the break-even label is above its line and
  // the buy label is below its line, so they do not meet: the gap between the two lines holds no label.
  // Tops with one-line labels (18 high): target 36 - 18 = 18, break-even 151.68 - 18 = 133.68, buy 160.5, stop 202.
  it("maps the lines and puts target and break-even above, buy and stop below", () => {
    const layout = layoutChart(base)!;
    const by = Object.fromEntries(layout.levels.map((l) => [l.kind, l]));
    expect(layout.levels.map((l) => l.kind)).toEqual(["target", "breakEven", "buy", "stop"]);
    expect(by.target!.y).toBe(36);
    expect(by.stop!.y).toBe(202);
    expect(by.buy!.y).toBeCloseTo(160.5, 2);
    expect(by.breakEven!.y).toBeCloseTo(151.68, 2);
    expect(by.target!.labelTop).toBeCloseTo(2 * 9, 9);
    expect(by.breakEven!.labelTop).toBeCloseTo(151.68 - 2 * 9, 2);
    expect(by.buy!.labelTop).toBeCloseTo(160.5, 9);
    expect(by.stop!.labelTop).toBeCloseTo(202, 9);
    // The line did not move: y is the plain formula value.
    expect(by.buy!.y).toBe(priceToY(268.15, 276.76, 265.28));
  });

  it("uses 34 units for a two-line label", () => {
    // Target y = 36, two lines above the line: top = 36 - 34 = 2, so the block is 2 to 36, inside the drawing.
    const layout = layoutChart({ ...base, lines: { ...base.lines, target: 2, stop: 2 } })!;
    const t = layout.levels[0]!;
    expect(t.labelHeight).toBe(34);
    expect(t.labelTop).toBeCloseTo(2, 9);
    // Stop y = 202, two lines below the line: block 202 to 236, inside the 238 high drawing.
    const s = layout.levels[3]!;
    expect(s.labelHeight).toBe(34);
    expect(s.labelTop).toBeCloseTo(202, 9);
    expect(s.labelTop + s.labelHeight).toBeLessThanOrEqual(VIEW_HEIGHT);
  });

  it("moves a label to the next gap with room when the gap next to its line is too small", () => {
    // A break-even on the target line (y 36). The gap above the line (0 to 36) holds the two-line target label (34)
    // and no more, so the break-even label (18) goes into the gap below the line, starting at y 36.
    const layout = layoutChart({
      ...base,
      breakEven: 276.76,
      lines: { target: 2, breakEven: 1, buy: 1, stop: 1 },
    })!;
    const by = Object.fromEntries(layout.levels.map((l) => [l.kind, l]));
    expect(by.target!.labelTop).toBeCloseTo(2, 9);
    expect(by.breakEven!.labelTop).toBeGreaterThanOrEqual(36 - 1e-9);
  });
});

describe("layoutChart properties", () => {
  const cases: ChartInput[] = [
    base,
    { ...base, lines: { target: 2, breakEven: 2, buy: 2, stop: 2 } },
    { ...base, breakEven: 268.16 },
    { target: 110, stop: 100, buy: 105, breakEven: 105.2, hasBreakEven: true, lines: { target: 2, breakEven: 1, buy: 2, stop: 2 } },
    { target: 100.3, stop: 100, buy: 100.15, breakEven: 100.16, hasBreakEven: true, lines: { target: 2, breakEven: 2, buy: 2, stop: 2 } },
  ];

  it("keeps target at 36, stop at 202, y falling as price rises and every label inside 238", () => {
    for (const c of cases) {
      const layout = layoutChart(c)!;
      const lv = layout.levels;
      expect(lv.find((l) => l.kind === "target")!.y).toBe(36);
      expect(lv.find((l) => l.kind === "stop")!.y).toBe(202);
      for (let i = 1; i < lv.length; i++) {
        expect(lv[i]!.price).toBeLessThanOrEqual(lv[i - 1]!.price);
        if (lv[i]!.price < lv[i - 1]!.price) expect(lv[i]!.y).toBeGreaterThan(lv[i - 1]!.y);
      }
      for (const level of lv) {
        expect(level.labelTop).toBeGreaterThanOrEqual(0);
        expect(level.labelTop + level.labelHeight).toBeLessThanOrEqual(VIEW_HEIGHT + 1e-9);
      }
    }
  });

  it("y is strictly decreasing in price across a sweep", () => {
    let prev = Infinity;
    for (let p = 265.28; p <= 276.76; p += 0.41) {
      const y = priceToY(p, 276.76, 265.28);
      expect(y).toBeLessThan(prev);
      prev = y;
    }
  });

  it("draws three levels when there is no break-even", () => {
    const layout = layoutChart({ ...base, hasBreakEven: false, breakEven: NaN })!;
    expect(layout.levels.map((l) => l.kind)).toEqual(["target", "buy", "stop"]);
  });

  it("returns null for bad input", () => {
    expect(layoutChart({ ...base, target: 268.15 })).toBeNull(); // target not above buy
    expect(layoutChart({ ...base, target: 260 })).toBeNull();
    expect(layoutChart({ ...base, stop: 268.15 })).toBeNull(); // stop not below buy
    expect(layoutChart({ ...base, stop: 270 })).toBeNull();
    expect(layoutChart({ ...base, buy: NaN })).toBeNull();
    expect(layoutChart({ ...base, target: Infinity })).toBeNull();
    expect(layoutChart({ ...base, stop: -Infinity })).toBeNull();
    expect(layoutChart({ ...base, breakEven: NaN })).toBeNull();
    expect(layoutChart({ ...base, lines: { ...base.lines, buy: 3 } })).toBeNull();
  });
});

describe("splitLabel", () => {
  // 33 characters * 7.5 = 247.5, not above 248: one line. 34 * 7.5 = 255 > 248: split.
  it("keeps a short label whole", () => {
    expect(splitLabel("Buy 268.15")).toEqual(["Buy 268.15"]);
    expect(splitLabel("a".repeat(33))).toEqual(["a".repeat(33)]);
  });

  it("splits a long label at the first ' · '", () => {
    // "Target 276.76 · +223.98 after costs (3.0R)" is 42 characters, 315 units.
    expect(splitLabel("Target 276.76 · +223.98 after costs (3.0R)")).toEqual([
      "Target 276.76",
      "+223.98 after costs (3.0R)",
    ]);
  });

  it("splits at the last space that fits when there is no ' · '", () => {
    // 40 characters: spaces at 5 and 20 and 34. Index 34 * 7.5 = 255 is too wide, so 20 is used.
    const text = "aaaaa bbbbbbbbbbbbbb cccccccccccccc dddd";
    expect(text.length).toBe(40);
    expect(splitLabel(text)).toEqual(["aaaaa bbbbbbbbbbbbbb", "cccccccccccccc dddd"]);
  });

  it("estimates width as characters x 7.5", () => {
    expect(estimateWidth("abcd")).toBe(30);
  });

  // Every chart label key, in English and in Bengali (needs-review), filled with the figures of the mockup example.
  const values = {
    price: "₹276.76",
    amount: "₹223.98",
  };
  // The target and stop labels are always two lines now and are fitted by fitFor (ui-price-chart-fit.test.ts), so this
  // test keeps the keys that still go through splitLabel and the line keys at their normal size.
  const LABEL_KEYS = [
    "trade.chart.sell-target",
    "trade.chart.sell-stop",
    "trade.chart.profit",
    "trade.chart.loss",
    "trade.chart.breakeven",
    "trade.chart.buy",
  ];
  it("leaves no line estimated above 248 for each chart label key in English and Bengali", () => {
    for (const language of ["en", "bn"] as const) {
      for (const key of LABEL_KEYS) {
        const label = fillTemplate(translate(STATIC_CATALOGUES, key, language), values);
        expect(label, `${key} ${language}`).not.toContain("{");
        for (const line of splitLabel(label)) {
          expect(estimateWidth(line), `${key} ${language}: ${label}`).toBeLessThanOrEqual(248);
        }
      }
    }
  });
});
