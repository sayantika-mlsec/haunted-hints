import { describe, expect, it } from "vitest";
import { simulateAccounts } from "../../apps/trade-checker/src/simulator/accounts";
import type { AccountBandPoint } from "../../apps/trade-checker/src/simulator/accounts";
import { seedFor } from "../../apps/trade-checker/src/simulator/seed";
import {
  BOTTOM,
  HEIGHT,
  SIDE,
  TOP,
  VIEW_BOX,
  WIDTH,
  bandPath,
  layoutAccount,
  middlePoints,
  xOf,
} from "../../apps/trade-checker/ui/account-chart-layout";

// Task 13.3, Requirements 154.4, 154.5, 154.15 and Property 15: the geometry of the Account_Chart.
// Drawing box: WIDTH 320, SIDE 16, so the plot runs from x = 16 to x = 320 - 16 = 304 and is 288 wide.
// Plot box: TOP 24 to BOTTOM 150, so it is 126 high and its vertical middle is (24 + 150) / 2 = 87.
// x(trade) = 16 + trade / tradesPerRun x 288. y(value) = 150 - (value - min) / (max - min) x 126.
const point = (trade: number, low: number, middle: number, high: number): AccountBandPoint => ({ trade, low, middle, high });
const inBox = (y: number): boolean => y >= TOP && y <= BOTTOM;

describe("account chart geometry", () => {
  it("uses its own drawing box, not the Price_Chart's and not the histogram's", () => {
    expect(VIEW_BOX).toBe("0 0 320 190");
    expect(VIEW_BOX).not.toBe("0 0 360 238");
    expect(VIEW_BOX).not.toBe("0 -24 320 200");
    expect([WIDTH, HEIGHT, SIDE, TOP, BOTTOM]).toEqual([320, 190, 16, 24, 150]);
  });

  it("places x at SIDE + trade / tradesPerRun x (WIDTH - 2 x SIDE)", () => {
    // Trade 0 of 10 is x = 16. Trade 5 of 10 is 16 + 0.5 x 288 = 160. Trade 10 of 10 is 16 + 288 = 304.
    expect(xOf(0, 10)).toBe(16);
    expect(xOf(5, 10)).toBe(160);
    expect(xOf(10, 10)).toBe(304);
  });

  it("puts the start line at the vertical middle for account 1000, a low of 800 and a high of 1200", () => {
    // min 800, max 1200, span 400. Start 1000: (1000 - 800) / 400 = 0.5, y = 150 - 0.5 x 126 = 87, the middle of the plot box.
    // Low 800 is level 0, y = 150. High 1200 is level 1, y = 150 - 126 = 24. Trade 0 holds the start value everywhere.
    const layout = layoutAccount([point(0, 1000, 1000, 1000), point(10, 800, 1000, 1200)], 1000, 10);
    expect(layout).not.toBeNull();
    expect(layout?.startY).toBe(87);
    expect(layout?.min).toBe(800);
    expect(layout?.max).toBe(1200);
    expect(layout?.points[0]).toEqual({ x: 16, low: 87, middle: 87, high: 87 });
    expect(layout?.points[1]).toEqual({ x: 304, low: 150, middle: 87, high: 24 });
  });

  it("scales over the start value too, so the dashed line is always inside the plot box", () => {
    // Every band value is 1500 to 2000 and the start is 1000. min 1000, max 2000, span 1000.
    // Start is level 0, y = 150. Low 1500 is level 0.5, y = 87. High 2000 is level 1, y = 24.
    const layout = layoutAccount([point(4, 1500, 1500, 2000)], 1000, 4);
    expect(layout?.startY).toBe(150);
    expect(layout?.points[0]).toEqual({ x: 304, low: 87, middle: 87, high: 24 });
  });

  it("sits at the vertical middle with finite numbers when every balance equals the account (flat range)", () => {
    // Win rate 100 and win size 0: every balance is 1000, so min = max = 1000 and span = 0. The level is one half
    // without any division, so every y is 150 - 0.5 x 126 = 87.
    const flat = Array.from({ length: 5 }, (_, i) => point(i * 25, 1000, 1000, 1000));
    const layout = layoutAccount(flat, 1000, 100);
    expect(layout?.startY).toBe(87);
    for (const p of layout?.points ?? []) {
      expect([p.low, p.middle, p.high]).toEqual([87, 87, 87]);
      expect(Number.isFinite(p.x)).toBe(true);
    }
    expect(bandPath(layout?.points ?? [])).not.toMatch(/NaN|Infinity/);
  });

  it("gives non-decreasing x and finite y inside the plot box for every sampled trade count", () => {
    for (const tradesPerRun of [1, 2, 99, 100, 101, 250, 1000]) {
      const { band } = simulateAccounts(5000, tradesPerRun, 20, seedFor(0), 1000, 200, 100);
      const layout = layoutAccount(band, 1000, tradesPerRun);
      expect(layout, String(tradesPerRun)).not.toBeNull();
      const points = layout?.points ?? [];
      expect(points[0]?.x).toBe(SIDE);
      expect(points[points.length - 1]?.x).toBe(WIDTH - SIDE);
      for (let i = 0; i < points.length; i += 1) {
        const p = points[i];
        if (p === undefined) throw new Error("missing point");
        if (i > 0) expect(p.x).toBeGreaterThanOrEqual(points[i - 1]?.x ?? 0);
        for (const y of [p.low, p.middle, p.high]) {
          expect(Number.isFinite(y)).toBe(true);
          expect(inBox(y)).toBe(true);
        }
        // A larger value has a smaller y, so the high line is never below the low line.
        expect(p.high).toBeLessThanOrEqual(p.low);
      }
      expect(inBox(layout?.startY ?? Number.NaN)).toBe(true);
    }
  });

  it("returns null for no sampled trade, a trades per run that is not above 0 and a value that is not finite", () => {
    expect(layoutAccount([], 1000, 10)).toBeNull();
    expect(layoutAccount([point(0, 1, 1, 1)], 1000, 0)).toBeNull();
    expect(layoutAccount([point(0, 1, 1, 1)], 1000, Number.NaN)).toBeNull();
    expect(layoutAccount([point(0, Number.NaN, 1, 1)], 1000, 10)).toBeNull();
    expect(layoutAccount([point(0, 1, 1, 1)], Number.POSITIVE_INFINITY, 10)).toBeNull();
  });

  it("writes the band outline and the middle line from the same points", () => {
    // Two points: (16, low 150, high 24) and (304, low 150, high 24) with middle 87 give the strings below.
    const layout = layoutAccount([point(0, 800, 1000, 1200), point(2, 800, 1000, 1200)], 1000, 2);
    expect(bandPath(layout?.points ?? [])).toBe("M 16 150 L 304 150 L 304 24 L 16 24 Z");
    expect(middlePoints(layout?.points ?? [])).toBe("16,87 304,87");
  });
});
