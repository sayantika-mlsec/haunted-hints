import { describe, expect, it } from "vitest";
import {
  LOW_PERCENT,
  balancesFor,
  deepestDropPercent,
  isWin,
  nextState,
  seedFor,
  seedToState,
  simulateAccounts,
  simulateStreaks,
  valueAtPercent,
  MEDIAN_PERCENT,
  HIGH_PERCENT,
} from "../../apps/trade-checker/src/simulator";

const W = true;
const L = false;

describe("balancesFor, hand cases", () => {
  it("account 1000, win 200, loss 100, outcomes W L L W L", () => {
    // Working: 1000 + 200 = 1200, 1200 - 100 = 1100, 1100 - 100 = 1000,
    // 1000 + 200 = 1200, 1200 - 100 = 1100.
    expect(balancesFor(1000, 200, 100, [W, L, L, W, L])).toEqual([1000, 1200, 1100, 1000, 1200, 1100]);
  });

  it("a balance of zero or less stays 0, even after a later win", () => {
    // Working: 250 - 100 = 150, 150 - 100 = 50, 50 - 100 = -50 which is zero or less so 0.
    // The later win leaves 0.
    expect(balancesFor(250, 200, 100, [L, L, L, W])).toEqual([250, 150, 50, 0, 0]);
  });

  it("a negative win size uses the same formula", () => {
    // Working: 1000 - 10 = 990, 990 - 100 = 890.
    expect(balancesFor(1000, -10, 100, [W, L])).toEqual([1000, 990, 890]);
  });

  it("a balance of exactly zero is ruined", () => {
    // Working: 200 - 100 = 100, 100 - 100 = 0 (zero or less), then a win leaves 0.
    expect(balancesFor(200, 500, 100, [L, L, W])).toEqual([200, 100, 0, 0]);
  });

  it("no outcomes gives the account alone", () => {
    // Working: n = 0 trades, so n + 1 = 1 balance.
    expect(balancesFor(1000, 200, 100, [])).toEqual([1000]);
  });

  it("returns n + 1 balances", () => {
    // Working: 7 outcomes give 8 balances.
    expect(balancesFor(1000, 200, 100, [W, W, L, W, L, L, W]).length).toBe(8);
  });
});

describe("balancesFor, RangeError", () => {
  const bad = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];

  it("account of zero, below zero or not finite", () => {
    for (const a of [0, -5, ...bad]) expect(() => balancesFor(a, 200, 100, [W])).toThrow(RangeError);
  });
  it("loss size of zero, below zero or not finite", () => {
    for (const l of [0, -5, ...bad]) expect(() => balancesFor(1000, 200, l, [W])).toThrow(RangeError);
  });
  it("win size not finite", () => {
    for (const w of bad) expect(() => balancesFor(1000, w, 100, [W])).toThrow(RangeError);
  });
  it("a win size of zero is accepted", () => {
    // Working: 1000 + 0 = 1000, 1000 - 100 = 900.
    expect(balancesFor(1000, 0, 100, [W, L])).toEqual([1000, 1000, 900]);
  });
});

describe("deepestDropPercent, hand cases", () => {
  it("1000, 1200, 1100, 1000, 1200, 1100 gives 16.666...", () => {
    // Working: the peak is 1200 from trade 1. The lowest balance after it is 1000.
    // (1200 - 1000) / 1200 x 100 = 16.666... The last drop (1200 - 1100) / 1200 x 100 = 8.33... is smaller.
    expect(deepestDropPercent([1000, 1200, 1100, 1000, 1200, 1100])).toBeCloseTo(50 / 3, 9);
  });

  it("250, 150, 50, 0, 0 gives 100", () => {
    // Working: the peak is 250. (250 - 0) / 250 x 100 = 100.
    expect(deepestDropPercent([250, 150, 50, 0, 0])).toBeCloseTo(100, 9);
  });

  it("1000, 990, 890 gives 11", () => {
    // Working: the peak is 1000. (1000 - 890) / 1000 x 100 = 11.
    expect(deepestDropPercent([1000, 990, 890])).toBeCloseTo(11, 9);
  });

  it("a list that never falls gives 0", () => {
    // Working: 1000, 1000, 1200, 1500 never falls below an earlier balance, so the drop is 0.
    expect(deepestDropPercent([1000, 1000, 1200, 1500])).toBe(0);
  });

  it("a list of one balance gives 0", () => {
    // Working: the only balance is the peak, so (1000 - 1000) / 1000 x 100 = 0.
    expect(deepestDropPercent([1000])).toBe(0);
  });
});

describe("deepestDropPercent, RangeError", () => {
  it("an empty list", () => {
    expect(() => deepestDropPercent([])).toThrow(RangeError);
  });
  it("a first balance of zero, below zero or not a number", () => {
    for (const first of [0, -1, Number.NaN]) expect(() => deepestDropPercent([first, 5])).toThrow(RangeError);
  });
});

const SEED = seedFor(0);

describe("simulateAccounts, hand cases", () => {
  it("win rate 0, 5 trades: every run is the same", () => {
    // Working: every trade loses, so the balances are 1000, 900, 800, 700, 600, 500 in every run.
    // Every deepest drop is (1000 - 500) / 1000 x 100 = 50.
    // All runs are the same, so the three percentiles are equal at every sampled trade.
    const out = simulateAccounts(0, 5, 20, SEED, 1000, 200, 100);
    expect(out.drops).toEqual(new Array(20).fill(50));
    expect(out.band.map((p) => p.trade)).toEqual([0, 1, 2, 3, 4, 5]);
    const expected = [1000, 900, 800, 700, 600, 500];
    expect(out.band.map((p) => p.low)).toEqual(expected);
    expect(out.band.map((p) => p.middle)).toEqual(expected);
    expect(out.band.map((p) => p.high)).toEqual(expected);
  });

  it("250 trades: k is 100, trade 1 is 2, trade 100 is 250", () => {
    // Working: k = smaller of 250 and 100 = 100.
    // j = 1: floor(1 x 250 / 100) = floor(2.5) = 2.
    // j = 100: floor(100 x 250 / 100) = 250.
    const out = simulateAccounts(5000, 250, 3, SEED, 1000, 200, 100);
    expect(out.band.length).toBe(101);
    expect(out.band[0].trade).toBe(0);
    expect(out.band[1].trade).toBe(2);
    expect(out.band[100].trade).toBe(250);
  });

  it("100 trades or fewer: every trade is sampled", () => {
    // Working: k = trades per run, so trade j is j x n / n = j for j = 0 to n.
    for (const n of [1, 2, 37, 100]) {
      const out = simulateAccounts(5000, n, 2, SEED, 1000, 200, 100);
      expect(out.band.map((p) => p.trade)).toEqual(Array.from({ length: n + 1 }, (_, j) => j));
    }
  });

  it("the low, middle and high percentiles use the named percents", () => {
    // Working: nearest-rank percents are 5, 50 and 95.
    expect([LOW_PERCENT, MEDIAN_PERCENT, HIGH_PERCENT]).toEqual([5, 50, 95]);
  });
});

describe("simulateAccounts, RangeError for each of the seven arguments", () => {
  const ok = [5000, 10, 3, SEED, 1000, 200, 100] as const;
  type Args = [number, number, number, number, number, number, number];
  const call = (index: number, value: number): void => {
    const args: Args = [...ok];
    args[index] = value;
    simulateAccounts(...args);
  };
  const cases: ReadonlyArray<readonly [string, number, readonly number[]]> = [
    ["win basis points", 0, [-1, 10001, 1.5, Number.NaN]],
    ["trades per run", 1, [0, 1.5, -3, Number.NaN]],
    ["run count", 2, [0, 1.5, -3, Number.NaN]],
    ["seed", 3, [-1, 1.5, Number.NaN]],
    ["account", 4, [0, -5, Number.NaN, Number.POSITIVE_INFINITY]],
    ["win size", 5, [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]],
    ["loss size", 6, [0, -5, Number.NaN, Number.POSITIVE_INFINITY]],
  ];
  for (const [name, index, values] of cases) {
    it(`${name}`, () => {
      for (const v of values) expect(() => call(index, v)).toThrow(RangeError);
    });
  }
  it("accepts the edges", () => {
    // Working: win basis points 0 and 10000, seed 0 and a win size of 0 are all valid.
    expect(() => call(0, 0)).not.toThrow();
    expect(() => call(0, 10000)).not.toThrow();
    expect(() => call(3, 0)).not.toThrow();
    expect(() => call(5, 0)).not.toThrow();
  });
});

/** Outcomes of every run, read from one stream in the order the simulator uses. */
function rebuildOutcomes(winBp: number, trades: number, runs: number, seed: number): boolean[][] {
  const all: boolean[][] = [];
  let state = seedToState(seed);
  for (let r = 0; r < runs; r++) {
    const row: boolean[] = [];
    for (let t = 0; t < trades; t++) {
      state = nextState(state);
      row.push(isWin(state, winBp));
    }
    all.push(row);
  }
  return all;
}

function longestLosses(row: readonly boolean[]): number {
  let current = 0;
  let best = 0;
  for (const won of row) {
    current = won ? 0 : current + 1;
    if (current > best) best = current;
  }
  return best;
}

describe("simulateAccounts against a rebuild from the generator", () => {
  const cases: ReadonlyArray<readonly [number, number, number, number]> = [
    [5000, 4, 3, SEED],
    [4000, 30, 25, 777],
    [6500, 12, 9, 0],
  ];
  for (const [winBp, trades, runs, seed] of cases) {
    it(`win ${winBp}, ${trades} trades, ${runs} runs, seed ${seed}`, () => {
      // Working: rebuild each run from seedToState, nextState and isWin, then work out its balances
      // and drop with balancesFor and deepestDropPercent, and take the percentiles with valueAtPercent.
      const outcomes = rebuildOutcomes(winBp, trades, runs, seed);
      const lists = outcomes.map((row) => balancesFor(1000, 200, 100, row));
      const out = simulateAccounts(winBp, trades, runs, seed, 1000, 200, 100);
      expect(out.drops).toEqual(lists.map((b) => deepestDropPercent(b)));
      expect(out.band.length).toBe(trades + 1);
      out.band.forEach((p, t) => {
        const column = lists.map((b) => b[t]);
        expect(p.trade).toBe(t);
        expect(p.low).toBe(valueAtPercent(column, LOW_PERCENT));
        expect(p.middle).toBe(valueAtPercent(column, MEDIAN_PERCENT));
        expect(p.high).toBe(valueAtPercent(column, HIGH_PERCENT));
      });
      // The rebuilt outcome stream is the stream simulateStreaks reads.
      expect(outcomes.map(longestLosses)).toEqual(simulateStreaks(winBp, trades, runs, seed));
    });
  }
});

describe("sample trades over a grid of trades per run", () => {
  for (const n of [1, 2, 99, 100, 101, 250, 1000]) {
    it(`${n} trades per run`, () => {
      // Working: k = smaller of n and 100. The count is k + 1, the first is 0, the last is n.
      const k = n < 100 ? n : 100;
      const trades = simulateAccounts(5000, n, 1, SEED, 1000, 200, 100).band.map((p) => p.trade);
      expect(trades.length).toBe(k + 1);
      expect(trades[0]).toBe(0);
      expect(trades[trades.length - 1]).toBe(n);
      for (let i = 1; i < trades.length; i++) expect(trades[i]).toBeGreaterThan(trades[i - 1]);
    });
  }
});
