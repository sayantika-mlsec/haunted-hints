import { describe, expect, it } from "vitest";
import { rewardInR, stopBelowBuyPercent } from "../../apps/trade-checker/src/price-hints";

describe("stopBelowBuyPercent", () => {
  it("buy 500, stop 490 gives 2", () => {
    // (500 - 490) / 500 * 100 = 10 / 500 * 100 = 2.
    expect(stopBelowBuyPercent(500, 490)).toBeCloseTo(2, 12);
  });
  it("does not round: buy 300, stop 100 gives 66.666...", () => {
    // (300 - 100) / 300 * 100 = 200 / 300 * 100 = 66.6666...
    expect(stopBelowBuyPercent(300, 100)).toBeCloseTo(200 / 3, 12);
  });
  it("is negative when the stop is above the buy price", () => {
    // (500 - 510) / 500 * 100 = -2.
    expect(stopBelowBuyPercent(500, 510)).toBeCloseTo(-2, 12);
  });
  it("is null for a non-positive buy price or non-finite input", () => {
    expect(stopBelowBuyPercent(0, 0)).toBeNull();
    expect(stopBelowBuyPercent(-5, -6)).toBeNull();
    expect(stopBelowBuyPercent(Number.NaN, 1)).toBeNull();
  });
});

describe("rewardInR", () => {
  it("buy 500, stop 490, target 520 gives 2", () => {
    // Reward = 520 - 500 = 20. Risk = 500 - 490 = 10. 20 / 10 = 2.
    expect(rewardInR(500, 490, 520)).toBe(2);
  });
  it("buy 200, stop 190, target 230 gives 3", () => {
    // Reward = 230 - 200 = 30. Risk = 200 - 190 = 10. 30 / 10 = 3.
    expect(rewardInR(200, 190, 230)).toBe(3);
  });
  it("does not round: buy 100, stop 97, target 105 gives 1.666...", () => {
    // Reward = 5. Risk = 3. 5 / 3 = 1.6666...
    expect(rewardInR(100, 97, 105)).toBeCloseTo(5 / 3, 12);
  });
  it("is negative when the target is below the buy price", () => {
    // Reward = 490 - 500 = -10. Risk = 10. -10 / 10 = -1.
    expect(rewardInR(500, 490, 490)).toBe(-1);
  });
  it("is null for zero risk, stop above buy, non-positive buy, or non-finite input", () => {
    expect(rewardInR(500, 500, 520)).toBeNull();
    expect(rewardInR(500, 510, 520)).toBeNull();
    expect(rewardInR(0, -1, 5)).toBeNull();
    expect(rewardInR(500, 490, Number.POSITIVE_INFINITY)).toBeNull();
  });
});
