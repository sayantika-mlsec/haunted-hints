import { describe, expect, it } from "vitest";
import { exactStreakChance } from "./helpers/streak-oracle";
import {
  hitShare,
  seedFor,
  simulateStreaks,
  summarise,
  winBasisPoints,
} from "../../apps/trade-checker/src/simulator";

describe("exact streak chance oracle, hand cases", () => {
  it("n 3, k 2, win 50% gives 0.375", () => {
    // Working: 3 trades have 2 x 2 x 2 = 8 equally likely sequences (W = win, L = loss).
    // A run of at least two losses is in LLL, LLW and WLL. That is 3 of 8.
    // 3 / 8 = 0.375.
    expect(exactStreakChance(3, 2, 0.5)).toBeCloseTo(0.375, 12);
  });

  it("n 1, k 1 equals the loss chance", () => {
    // Working: one trade has a streak of 1 only if it is a loss.
    // With win chance 0.4 the loss chance is 1 - 0.4 = 0.6.
    expect(exactStreakChance(1, 1, 0.4)).toBeCloseTo(1 - 0.4, 12);
  });

  it("k equal to n equals the loss chance to the power n", () => {
    // Working: a streak of n in n trades needs every trade to be a loss.
    // With win chance 0.6 the loss chance is 0.4, and 0.4 x 0.4 x 0.4 x 0.4 = 0.0256.
    const loss = 1 - 0.6;
    expect(exactStreakChance(4, 4, 0.6)).toBeCloseTo(loss ** 4, 12);
  });
});

const RUN_COUNT = 2000;
const SEED = seedFor(0);

// Hit_Share is a percent (0 to 100). The oracle is a chance (0 to 1). Divide by 100 to compare.
function simulatedChance(n: number, k: number, winPercent: number): number {
  const list = simulateStreaks(winBasisPoints(winPercent), n, RUN_COUNT, SEED);
  return hitShare(list, k) / 100;
}

// Tolerance is 4 standard errors, with SE = sqrt(p x (1 - p) / 2000) and p the oracle value.
// Working for p = 0.8101: p x (1 - p) = 0.8101 x 0.1899 = 0.15384, divided by 2000 = 0.0000769,
// SE = 0.00877, tolerance = 4 x 0.00877 = 0.0351.
function tolerance(p: number): number {
  return 4 * Math.sqrt((p * (1 - p)) / RUN_COUNT);
}

describe("simulated Hit_Share against the oracle", () => {
  const cases: ReadonlyArray<readonly [number, number, number]> = [
    [100, 5, 50],
    [100, 5, 40],
    [100, 8, 40],
    [50, 4, 60],
  ];
  for (const [n, k, winPercent] of cases) {
    it(`n ${n}, k ${k}, win ${winPercent}% is within 4 standard errors`, () => {
      const expected = exactStreakChance(n, k, winPercent / 100);
      const actual = simulatedChance(n, k, winPercent);
      expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance(expected));
    });
  }
});

describe("simulation edge cases", () => {
  it("win 0% gives Median, High and Max equal to Trades_Per_Run and Hit_Share 100", () => {
    // Working: every trade is a loss, so every Run has a streak of 20.
    const list = simulateStreaks(winBasisPoints(0), 20, RUN_COUNT, SEED);
    const figures = summarise(list);
    expect(figures.median).toBe(20);
    expect(figures.high).toBe(20);
    expect(figures.max).toBe(20);
    expect(hitShare(list, 20)).toBe(100);
  });

  it("win 100% gives Hit_Share 0", () => {
    // Working: no trade is a loss, so no Run has a streak of 1 or more.
    const list = simulateStreaks(winBasisPoints(100), 20, RUN_COUNT, SEED);
    expect(hitShare(list, 1)).toBe(0);
  });

  it("Trades_Per_Run 1 matches the loss chance", () => {
    // Working: with win 50% the loss chance is 1 - 0.5 = 0.5, and a streak of 1 needs one loss.
    const expected = exactStreakChance(1, 1, 50 / 100);
    expect(Math.abs(simulatedChance(1, 1, 50) - expected)).toBeLessThanOrEqual(tolerance(expected));
  });

  it("Check_Length equal to Trades_Per_Run matches (1 - w) to the power n", () => {
    // Working: n 5, win 50%. All five trades must be losses: 0.5 to the power 5 = 1 / 32 = 0.03125.
    // SE = sqrt(0.03125 x 0.96875 / 2000) = 0.00389, tolerance = 4 x 0.00389 = 0.0156.
    const expected = (1 - 50 / 100) ** 5;
    expect(Math.abs(simulatedChance(5, 5, 50) - expected)).toBeLessThanOrEqual(tolerance(expected));
  });
});
