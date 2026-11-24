import { describe, expect, it } from "vitest";
import { simulateStreaks } from "../../apps/trade-checker/src/simulator/simulate";
import { makeRng } from "./helpers/rng";

describe("simulateStreaks", () => {
  it("gives Trades_Per_Run in every Run at win rate 0 and 0 at 10000", () => {
    expect(simulateStreaks(0, 7, 20, 3)).toEqual(new Array(20).fill(7));
    expect(simulateStreaks(10000, 7, 20, 3)).toEqual(new Array(20).fill(0));
  });

  it("gives only 0 or 1 when Trades_Per_Run is 1", () => {
    const list = simulateStreaks(5000, 1, 200, 11);
    expect(list).toHaveLength(200);
    for (const v of list) expect(v === 0 || v === 1).toBe(true);
  });

  it("takes trades in stream order across Runs, without restarting", () => {
    // Seed 0 gives state 1. Four steps (xorshift32 with 13, 17, 5):
    //   1 -> 270369       270369 % 10000 = 369
    //   270369 -> 67634689   % 10000 = 4689
    //   67634689 -> 2647435461   % 10000 = 5461
    //   2647435461 -> 307599695  % 10000 = 9695
    // Win basis points 5000: a trade wins when the residue is below 5000.
    //   369 win, 4689 win, 5461 loss, 9695 loss.
    // Trades_Per_Run 2, Run_Count 2: Run 1 = trades 1, 2 = win, win = streak 0.
    //   Run 2 = trades 3, 4 = loss, loss = streak 2. A restart per Run would give [0, 0].
    expect(simulateStreaks(5000, 2, 2, 0)).toEqual([0, 2]);
    // Trades_Per_Run 1, Run_Count 4: win, win, loss, loss gives 0, 0, 1, 1.
    expect(simulateStreaks(5000, 1, 4, 0)).toEqual([0, 0, 1, 1]);
    // Trades_Per_Run 4, Run_Count 1: win, win, loss, loss gives a best of 2.
    expect(simulateStreaks(5000, 4, 1, 0)).toEqual([2]);
    // Trades_Per_Run 3, Run_Count 1: win, win, loss gives a best of 1.
    expect(simulateStreaks(5000, 3, 1, 0)).toEqual([1]);
  });

  it("gives equal lists for equal arguments and different lists for different Seeds", () => {
    expect(simulateStreaks(4000, 50, 100, 5)).toEqual(simulateStreaks(4000, 50, 100, 5));
    expect(simulateStreaks(4000, 50, 100, 5)).not.toEqual(simulateStreaks(4000, 50, 100, 6));
  });

  it("runs the full-size example: 2000 values from 0 to 1000, equal on two calls", () => {
    const a = simulateStreaks(5000, 1000, 2000, 42);
    const b = simulateStreaks(5000, 1000, 2000, 42);
    expect(a).toHaveLength(2000);
    for (const v of a) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1000);
    }
    expect(a).toEqual(b);
  });

  it("throws RangeError for an argument that is not a whole number in range", () => {
    const bad: ReadonlyArray<readonly [number, number, number, number]> = [
      [-1, 10, 10, 0],
      [10001, 10, 10, 0],
      [5000.5, 10, 10, 0],
      [Number.NaN, 10, 10, 0],
      [5000, 0, 10, 0],
      [5000, 1.5, 10, 0],
      [5000, Number.POSITIVE_INFINITY, 10, 0],
      [5000, 10, 0, 0],
      [5000, 10, 2.5, 0],
      [5000, 10, 10, -1],
      [5000, 10, 10, 0.5],
      [5000, 10, 10, Number.NaN],
    ];
    for (const [w, t, r, s] of bad) {
      expect(() => simulateStreaks(w, t, r, s)).toThrow(RangeError);
      expect(() => simulateStreaks(w, t, r, s)).toThrow("sim:argument-invalid");
    }
  });
});

describe("Feature: trade-simulator, Property 1: Longest_Streak is within bounds", () => {
  it("every value is a whole number from 0 to Trades_Per_Run and the list has Run_Count entries", { timeout: 120_000 }, () => {
    // Validates: Requirements 3.1, 3.3, 3.4
    const rng = makeRng(20240101);
    const reached = {
      winZero: false,
      winFull: false,
      winBetween: false,
      tradesOne: false,
      checkEqualsTrades: false,
      checkBelowTrades: false,
    };
    for (let i = 0; i < 2000; i++) {
      const pick = i % 4;
      const win = pick === 0 ? 0 : pick === 1 ? 10000 : rng.int(0, 10000);
      const trades = i % 7 === 0 ? 1 : rng.int(1, 200);
      const runs = rng.int(1, 100);
      const seed = rng.int(0, 4294967294);
      const list = simulateStreaks(win, trades, runs, seed);

      if (win === 0) reached.winZero = true;
      else if (win === 10000) reached.winFull = true;
      else reached.winBetween = true;
      if (trades === 1) reached.tradesOne = true;
      // Check_Length is drawn for the branch list of Requirement 11.9.
      const check = rng.int(1, trades);
      if (check === trades) reached.checkEqualsTrades = true;
      else reached.checkBelowTrades = true;

      expect(list).toHaveLength(runs);
      for (const v of list) {
        expect(v % 1).toBe(0);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(trades);
      }
    }
    expect(reached).toEqual({
      winZero: true,
      winFull: true,
      winBetween: true,
      tradesOne: true,
      checkEqualsTrades: true,
      checkBelowTrades: true,
    });
  });
});
