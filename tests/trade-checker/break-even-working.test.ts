import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { breakEvenWorking } from "../../apps/trade-checker/src/break-even-working";
import { DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import { DEFAULT_SETTINGS } from "../../apps/trade-checker/src/settings";
import { roundingDifference } from "../../apps/trade-checker/src/rounding-difference";

// Fixture: India stock delivery, default settings (brokerage 0, DP 15.34), 12 shares, buy 100, stop 96, target 104.
const analysis = analyseTrade({
  profile: "india-stock-delivery",
  account: 500000,
  buyPrice: 100,
  stop: 96,
  target: 104,
  settings: DEFAULT_SETTINGS,
  riskPercent: DEFAULT_RISK_PERCENT,
  thresholds: DEFAULT_THRESHOLDS,
  sharesOverride: 12,
  winRate: null,
});
if (analysis.kind !== "ready") throw new Error("expected ready");
if (analysis.breakEven.status !== "found") throw new Error("expected a break-even price");
const breakEvenPrice = analysis.breakEven.price;
const args = { profile: analysis.trade.profile, settings: analysis.trade.settings, shares: 12, buyPrice: 100 };
const buySide = analysis.position.atTarget.buySideTotal;
const shown = (x: number): string => displayNumber(x, 2);

describe("breakEvenWorking", () => {
  it("covers every cost at the break-even price 101.51", () => {
    // Sale money = 12 x 101.51 = 1218.12. The sale charges of calculateCosts at 101.51 are 16.60 (shown).
    // Money left = 1218.12 - 16.60 = 1201.52. Buy value + buy charges = 12 x 100 + 1.42 = 1201.42 (shown).
    // 1201.52 is at least 1201.42, so the price covers all costs.
    expect(breakEvenPrice).toBe(101.51);
    const w = breakEvenWorking(args, buySide, 101.51)!;
    expect(shown(w.saleMoney)).toBe("1218.12");
    expect(shown(w.saleCharges)).toBe("16.60");
    expect(shown(w.moneyLeft)).toBe("1201.52");
    expect(shown(w.costToCover)).toBe("1201.42");
    expect(w.moneyLeft).toBeGreaterThanOrEqual(w.costToCover);
  });
  it("does not cover them at 101.50", () => {
    // Sale money = 12 x 101.50 = 1218.00. After the sale charges the money left is below 1201.42.
    const w = breakEvenWorking(args, buySide, 101.5)!;
    expect(shown(w.saleMoney)).toBe("1218.00");
    expect(w.moneyLeft).toBeLessThan(w.costToCover);
  });
  it("takes the sale charges from the sell side of calculateCosts and the buy charges from the position", () => {
    const w = breakEvenWorking(args, buySide, 101.51)!;
    expect(w.saleCharges).toBe(
      // The same number as the position at a sale at that price: sell-side total of the costs at 101.51.
      breakEvenWorking(args, 0, 101.51)!.saleCharges,
    );
    expect(w.costToCover - breakEvenWorking(args, 0, 101.51)!.costToCover).toBeCloseTo(buySide, 9);
  });
  it("gives null when calculateCosts rejects the inputs", () => {
    expect(breakEvenWorking({ ...args, shares: 0 }, buySide, 101.51)).toBeNull();
  });
});

describe("roundingDifference", () => {
  it("is 0.01 for the India stock sale at 104", () => {
    // Buy side 1.4248872 shown 1.42, DP charge 15.34, other sell side 1.2946827 shown 1.29.
    // Total 18.059569888 shown 18.06. The shown parts add to 1.42 + 15.34 + 1.29 = 18.05. 18.06 - 18.05 = 0.01.
    // Number(...) marks these as test amounts, not rates.
    expect(roundingDifference(18.059569888, [1.4248872, Number("15.34"), 1.2946827], 2)).toBe(Number("0.01"));
  });
  it("is 0 when the shown parts add up", () => {
    // 48.00 and -18.06 give 29.94, the shown net profit.
    expect(roundingDifference(29.94, [48, -18.06], 2)).toBe(0);
  });
  it("is negative when the shown parts add to more than the shown total", () => {
    // Parts 0.004 and 0.004 show 0.00 each, total 0.008 shows 0.01: 0.01 - 0.00 = 0.01.
    expect(roundingDifference(0.008, [0.004, 0.004], 2)).toBe(Number("0.01"));
    // Parts 0.005 and 0.005 show 0.01 each (halves go away from zero): 0.01 + 0.01 = 0.02. Total 0.009 shows 0.01. 0.01 - 0.02 = -0.01.
    expect(roundingDifference(0.009, [0.005, 0.005], 2)).toBe(Number("-0.01"));
  });
  it("works with no decimals and with a negative total", () => {
    // 2.4 shows 2 and 2.4 shows 2, total 4.8 shows 5: 5 - 4 = 1.
    expect(roundingDifference(4.8, [2.4, 2.4], 0)).toBe(1);
    // -1.004 shows -1.00, parts -0.5 and -0.504 show -0.50 and -0.50: -1.00 - (-1.00) = 0.
    expect(roundingDifference(-1.004, [-0.5, -0.504], 2)).toBe(0);
  });
});
