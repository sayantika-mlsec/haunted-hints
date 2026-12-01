import { describe, expect, it } from "vitest";
import { translate } from "skeleton";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import {
  estimateWidth,
  layoutChart,
  ABOVE_BASELINE_OFFSET,
  BELOW_BASELINE_OFFSET,
  LABEL_TEXT_SIZE,
  SECOND_LINE_DY,
  TEXT_ASCENT_RATIO,
  TEXT_CLEARANCE,
  TEXT_DESCENT_RATIO,
  placeBreakEven,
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
  // The bar starts at y 40 (room for a two-line label above the target line, text 7 clear of it; before 36) and the
  // target and break-even labels sit above their lines, the buy and stop labels below.
  // Range = 276.76 - 265.28 = 11.48.
  // Buy: (276.76 - 268.15) / 11.48 = 8.61 / 11.48 = 0.75, y = 40 + 0.75 * 166 = 164.5 (before 160.5).
  // Break-even: 8.00 / 11.48 = 0.69686, y = 40 + 0.69686 * 166 = 155.68 (before 151.68).
  // The lines are 164.5 - 155.68 = 8.82 apart, under one block (18), but the break-even label is above its line and
  // the buy label is below its line, so they do not meet: the gap between the two lines holds no label.
  // Text 7 clear of the line. A one-line label above its line has its text end 14.5 under the block top, so the top is
  // line - 7 - 14.5. A label below its line has its text start 3.5 under the top, so the top is line + 7 - 3.5.
  // Tops with one-line labels (before in brackets): target 40 - 21.5 = 18.5 (18), break-even 155.68 - 21.5 = 134.18 (133.68),
  // buy 164.5 + 3.5 = 168 (160.5), stop 206 + 3.5 = 209.5 (202).
  it("maps the lines and puts target and break-even above, buy and stop below", () => {
    const layout = layoutChart(base)!;
    const by = Object.fromEntries(layout.levels.map((l) => [l.kind, l]));
    expect(layout.levels.map((l) => l.kind)).toEqual(["target", "breakEven", "buy", "stop"]);
    expect(by.target!.y).toBe(40);
    expect(by.stop!.y).toBe(206);
    expect(by.buy!.y).toBeCloseTo(164.5, 2);
    expect(by.breakEven!.y).toBeCloseTo(155.68, 2);
    expect(by.target!.labelTop).toBeCloseTo(18.5, 9);
    expect(by.breakEven!.labelTop).toBeCloseTo(134.18, 2);
    expect(by.buy!.labelTop).toBeCloseTo(168, 9);
    expect(by.stop!.labelTop).toBeCloseTo(209.5, 9);
    // The line did not move: y is the plain formula value.
    expect(by.buy!.y).toBe(priceToY(268.15, 276.76, 265.28));
  });

  it("uses 34 units for a two-line label", () => {
    // Target y = 40, two lines above the line: the text ends 30.5 under the top, so top = 40 - 7 - 30.5 = 2.5 (before 2).
    const layout = layoutChart({ ...base, lines: { ...base.lines, target: 2, stop: 2 } })!;
    const t = layout.levels[0]!;
    expect(t.labelHeight).toBe(34);
    expect(t.labelTop).toBeCloseTo(2.5, 9);
    // Stop y = 206, two lines below the line: top = 206 + 7 - 3.5 = 209.5, block 209.5 to 243.5, inside the 246 high drawing (before 202 to 236 in 238).
    const s = layout.levels[3]!;
    expect(s.labelHeight).toBe(34);
    expect(s.labelTop).toBeCloseTo(209.5, 9);
    expect(s.labelTop + s.labelHeight).toBeLessThanOrEqual(VIEW_HEIGHT);
  });

  it("moves a label to the next gap with room when the gap next to its line is too small", () => {
    // A break-even on the target line (y 40). The gap above the line (0 to 40) holds the two-line target label (34)
    // and no more, so the break-even label goes into the gap below the line. Its text starts 0.5 under its top and must
    // be 7 under the line, so the top is 40 + 7 - 0.5 = 46.5 (before: 36).
    const layout = layoutChart({
      ...base,
      breakEven: 276.76,
      lines: { target: 2, breakEven: 1, buy: 1, stop: 1 },
    })!;
    const by = Object.fromEntries(layout.levels.map((l) => [l.kind, l]));
    expect(by.target!.labelTop).toBeCloseTo(2.5, 9);
    expect(by.breakEven!.labelTop).toBeCloseTo(46.5, 9);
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

  it("keeps target at 40, stop at 206, y falling as price rises and every label inside 246", () => {
    for (const c of cases) {
      const layout = layoutChart(c)!;
      const lv = layout.levels;
      expect(lv.find((l) => l.kind === "target")!.y).toBe(40);
      expect(lv.find((l) => l.kind === "stop")!.y).toBe(206);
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

describe("placeBreakEven drawing", () => {
  const noLineInsideLabel = (layout: NonNullable<ReturnType<typeof layoutChart>>): void => {
    for (const level of layout.levels) {
      for (const line of layout.levels) {
        const inside = line.y > level.labelTop + 1e-9 && line.y < level.labelTop + level.labelHeight - 1e-9;
        expect(inside).toBe(false);
      }
    }
  };
  it("draws a break-even a few cents above buy at least 10 units above the buy line", () => {
    // Buy 100, break-even 100.01, stop 96, target 104. Range = 104 - 96 = 8.
    // Buy y = 40 + (104 - 100) / 8 * 166 = 40 + 83 = 123. Real break-even y = 40 + 3.99 / 8 * 166 = 122.79, 0.21 apart.
    // 10 units is 10 / 166 * 8 = 0.48193 of price, so the line is drawn at 100.48193, y = 40 + 3.51807 / 8 * 166 = 113.
    // The target line (y 40) is 83 units above buy, so 10 fits and the line is not held back by it.
    const placed = placeBreakEven(100, 100.01, 104, 96);
    expect(placed.shifted).toBe(true);
    expect(placed.price).toBeCloseTo(100 + (10 / 166) * 8, 9);
    const layout = layoutChart({ target: 104, stop: 96, buy: 100, breakEven: placed.price, hasBreakEven: true, lines: { target: 2, breakEven: 1, buy: 1, stop: 2 } })!;
    const by = Object.fromEntries(layout.levels.map((l) => [l.kind, l]));
    expect(by.buy!.y).toBeCloseTo(123, 9);
    expect(by.breakEven!.y).toBeCloseTo(113, 9);
    expect(by.buy!.y - by.breakEven!.y).toBeGreaterThanOrEqual(10 - 1e-9);
    expect(by.breakEven!.y).toBeGreaterThan(by.target!.y);
    expect(by.target!.y).toBe(40);
    expect(by.stop!.y).toBe(206);
    noLineInsideLabel(layout);
  });
  it("uses the largest gap that fits when the target is closer than 10 units", () => {
    // Buy 100, stop 99, target 100.04. Range 1.04, target is 0.04 / 1.04 * 166 = 6.38 units above buy: the line goes to the target.
    const placed = placeBreakEven(100, 100.01, 100.04, 99);
    expect(placed).toEqual({ price: 100.04, shifted: true });
  });
  it("does not move a break-even that is already 10 or more units above buy", () => {
    // Buy 100, break-even 101.5, stop 96, target 104. Gap = 1.5 / 8 * 166 = 31.1 units, so no shift.
    const placed = placeBreakEven(100, 101.5, 104, 96);
    expect(placed).toEqual({ price: 101.5, shifted: false });
  });
});

describe("clear space between lines and label text", () => {
  // The text of a label starts at labelTop + the first baseline offset (11 above its line, 14 below) minus the letter
  // height (0.75 x 14 = 10.5), and ends at the last baseline (16 lower for a second line) plus the descender (0.25 x 14 = 3.5).
  const inkOf = (level: { kind: string; labelTop: number; labelHeight: number }): { top: number; bottom: number } => {
    const above = level.kind === "target" || level.kind === "breakEven";
    const first = level.labelTop + (above ? ABOVE_BASELINE_OFFSET : BELOW_BASELINE_OFFSET);
    const extra = level.labelHeight === 34 ? SECOND_LINE_DY : 0;
    return {
      top: first - TEXT_ASCENT_RATIO * LABEL_TEXT_SIZE,
      bottom: first + extra + TEXT_DESCENT_RATIO * LABEL_TEXT_SIZE,
    };
  };
  const checkClearance = (input: ChartInput): void => {
    const layout = layoutChart(input);
    expect(layout, JSON.stringify(input)).not.toBeNull();
    for (const level of layout!.levels) {
      const ink = inkOf(level);
      expect(ink.top, `${level.kind} text top`).toBeGreaterThanOrEqual(0);
      expect(ink.bottom, `${level.kind} text bottom`).toBeLessThanOrEqual(VIEW_HEIGHT);
      for (const line of layout!.levels) {
        const distance = line.y >= ink.top && line.y <= ink.bottom ? 0 : Math.min(Math.abs(line.y - ink.top), Math.abs(line.y - ink.bottom));
        expect(distance, `${line.kind} line to ${level.kind} text`).toBeGreaterThanOrEqual(TEXT_CLEARANCE - 1e-9);
      }
    }
  };
  const mixed = { target: 2, breakEven: 1, buy: 1, stop: 2 } as const;
  const allTwo = { target: 2, breakEven: 2, buy: 2, stop: 2 } as const;
  const allOne = { target: 1, breakEven: 1, buy: 1, stop: 1 } as const;
  it("US example: buy 100, break-even 100.01 (drawn 100.48193), stop 96, target 104", () => {
    // Range 8. Lines: target y 40, break-even 40 + 3.51807 / 8 * 166 = 113, buy 40 + 4 / 8 * 166 = 123, stop 206.
    // Text 7 clear of the line: target (two lines, text 0.5 to 30.5 under the top) top = 40 - 7 - 30.5 = 2.5.
    // Break-even (one line, text 0.5 to 14.5) top = 113 - 7 - 14.5 = 91.5. Buy (text 3.5 to 17.5) top = 123 + 7 - 3.5 = 126.5.
    // Stop (two lines, text 3.5 to 33.5) top = 206 + 7 - 3.5 = 209.5, text ends at 209.5 + 33.5 = 243, inside 246.
    const be = placeBreakEven(100, 100.01, 104, 96).price;
    const input: ChartInput = { target: 104, stop: 96, buy: 100, breakEven: be, hasBreakEven: true, lines: mixed };
    const by = Object.fromEntries(layoutChart(input)!.levels.map((l) => [l.kind, l]));
    expect(by.target!.labelTop).toBeCloseTo(2.5, 9);
    expect(by.breakEven!.labelTop).toBeCloseTo(91.5, 9);
    expect(by.buy!.labelTop).toBeCloseTo(126.5, 9);
    expect(by.stop!.labelTop).toBeCloseTo(209.5, 9);
    for (const lines of [mixed, allTwo, allOne]) checkClearance({ ...input, lines });
  });
  it("India example: buy 100, break-even 101.51, stop 96, target 104", () => {
    // Break-even y = 40 + 2.49 / 8 * 166 = 91.7, buy y = 123: 31.3 apart, so no shift is needed and the
    // break-even label (above its line) and the buy label (below its line) keep 7 clear.
    for (const lines of [mixed, allTwo, allOne]) {
      checkClearance({ target: 104, stop: 96, buy: 100, breakEven: placeBreakEven(100, 101.51, 104, 96).price, hasBreakEven: true, lines });
    }
  });
  it("tight examples: lines close together, and a gap too small for a label plus the clear space", () => {
    // Target 100.3, stop 100, buy 100.15, break-even 100.16: buy y = 123, break-even y = 40 + 0.14 / 0.3 * 166 = 117.5,
    // 5.5 apart, so no label fits between them and the labels use the gaps above and below.
    // Buy 103.9 with target 104: the target is 0.1 / 8 * 166 = 2.1 units above buy, so the break-even is drawn on the target line.
    const cases: ChartInput[] = [
      { target: 100.3, stop: 100, buy: 100.15, breakEven: 100.16, hasBreakEven: true, lines: allTwo },
      { target: 100.3, stop: 100, buy: 100.15, breakEven: 100.16, hasBreakEven: true, lines: allOne },
      { target: 104, stop: 96, buy: 103.9, breakEven: placeBreakEven(103.9, 103.91, 104, 96).price, hasBreakEven: true, lines: allTwo },
      { target: 104, stop: 96, buy: 96.1, breakEven: placeBreakEven(96.1, 96.11, 104, 96).price, hasBreakEven: true, lines: allTwo },
      { target: 104, stop: 96, buy: 100, breakEven: 100, hasBreakEven: false, lines: allTwo },
    ];
    for (const input of cases) checkClearance(input);
  });
});