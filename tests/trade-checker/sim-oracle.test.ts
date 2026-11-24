import { describe, expect, it } from "vitest";
import { exactStreakChance } from "./helpers/streak-oracle";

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
