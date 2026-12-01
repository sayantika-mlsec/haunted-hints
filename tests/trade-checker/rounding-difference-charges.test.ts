import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import { roundingDifference } from "../../apps/trade-checker/src/rounding-difference";
import { DEFAULT_SETTINGS } from "../../apps/trade-checker/src/settings";
import type { Profile } from "../../apps/trade-checker/fees/types";

function ready(profile: Profile, buyPrice: number, stop: number, target: number) {
  const a = analyseTrade({
    profile,
    account: 500000,
    buyPrice,
    stop,
    target,
    settings: DEFAULT_SETTINGS,
    riskPercent: DEFAULT_RISK_PERCENT,
    thresholds: DEFAULT_THRESHOLDS,
    sharesOverride: 12,
    winRate: null,
  });
  if (a.kind !== "ready") throw new Error("expected ready");
  return a;
}

describe("rounding difference for the charge parts", () => {
  it("takes the buy-side total, the DP charge and the other sell-side lines as signed parts", () => {
    // India stock at 104, 12 shares from 100, default settings.
    // Buy side 1.4248872 shown 1.42. DP charge 15.34. Other sell side 1.2946827 shown 1.29.
    // Total 18.059569888 shown 18.06. The shown parts add to 1.42 + 15.34 + 1.29 = 18.05. 18.06 - 18.05 = 0.01.
    const side = ready("india-stock-delivery", 100, 96, 104).position.atTarget;
    const dp = side.lines.filter((l) => l.charge === "dp-charge").reduce((sum, l) => sum + l.amount, 0);
    const otherSell = side.lines.filter((l) => l.side === "sell" && l.charge !== "dp-charge").reduce((sum, l) => sum + l.amount, 0);
    expect(displayNumber(side.buySideTotal, 2)).toBe("1.42");
    expect(displayNumber(dp, 2)).toBe("15.34");
    expect(displayNumber(otherSell, 2)).toBe("1.29");
    expect(displayNumber(side.roundTripTotal, 2)).toBe("18.06");
    // Number(...) marks this as a test amount, not a rate.
    expect(roundingDifference(side.roundTripTotal, [side.buySideTotal, dp, otherSell], 2)).toBe(Number("0.01"));
  });
  it("works for the sell-side card alone: the DP charge and the other sell lines against the sell total", () => {
    // Sell side total 15.34 + 1.2946827 = 16.6346827 shown 16.63. The shown parts 15.34 + 1.29 = 16.63 add to it: difference 0.
    const side = ready("india-stock-delivery", 100, 96, 104).position.atTarget;
    const dp = side.lines.filter((l) => l.charge === "dp-charge").reduce((sum, l) => sum + l.amount, 0);
    const otherSell = side.lines.filter((l) => l.side === "sell" && l.charge !== "dp-charge").reduce((sum, l) => sum + l.amount, 0);
    expect(displayNumber(side.sellSideTotal, 2)).toBe("16.63");
    expect(roundingDifference(side.sellSideTotal, [dp, otherSell], 2)).toBe(0);
  });
  it("gives a difference for the US profile with no DP charge", () => {
    // No DP line: the parts are the buy side (zero for a commission-free broker) and the sell-side lines.
    const side = ready("us-stock-etf", 100, 96, 104).position.atTarget;
    expect(side.lines.some((l) => l.charge === "dp-charge")).toBe(false);
    const sell = side.lines.filter((l) => l.side === "sell").map((l) => l.amount);
    const difference = roundingDifference(side.roundTripTotal, [side.buySideTotal, ...sell], 2);
    expect(Number.isFinite(difference)).toBe(true);
    expect(Math.abs(difference)).toBeLessThan(0.05);
  });
});
