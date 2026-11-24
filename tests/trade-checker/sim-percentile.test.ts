import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import { hitShare, streakLoss, streakLossPercent, summarise } from "../../apps/trade-checker/src/simulator/figures";
import { simulateStreaks } from "../../apps/trade-checker/src/simulator/simulate";
import { makeRng } from "./helpers/rng";
import {
  HIGH_PERCENT,
  MEDIAN_PERCENT,
  rankFor,
  valueAtPercent,
} from "../../apps/trade-checker/src/simulator/percentile";

describe("simulator percentile rule", () => {
  const sorted = [0, 1, 1, 2, 2, 3, 3, 4, 5, 9];

  it("works the 10-Run hand case", () => {
    // Hand working, 10 Runs, sorted 0, 1, 1, 2, 2, 3, 3, 4, 5, 9.
    // Median: ceil(50 x 10 / 100) = ceil(5) = 5. Integer form: 500 + 99 = 599,
    //   599 % 100 = 99, (599 - 99) / 100 = 5. Entry 5 is 2.
    // High: ceil(95 x 10 / 100) = ceil(9.5) = 10. Integer form: 950 + 99 = 1049,
    //   1049 % 100 = 49, (1049 - 49) / 100 = 10. Entry 10 is 9.
    expect(rankFor(MEDIAN_PERCENT, 10)).toBe(5);
    expect(valueAtPercent(sorted, MEDIAN_PERCENT)).toBe(2);
    expect(rankFor(HIGH_PERCENT, 10)).toBe(10);
    expect(valueAtPercent(sorted, HIGH_PERCENT)).toBe(9);
  });

  it("gives the same result for an unsorted input and leaves it unchanged", () => {
    const unsorted = [3, 9, 1, 0, 5, 2, 4, 1, 3, 2];
    const before = [...unsorted];
    expect(valueAtPercent(unsorted, MEDIAN_PERCENT)).toBe(2);
    expect(valueAtPercent(unsorted, HIGH_PERCENT)).toBe(9);
    expect(unsorted).toEqual(before);
  });

  it("gives ranks 1000 and 1900 at 2000 Runs", () => {
    // 50 x 2000 = 100000, + 99 = 100099, % 100 = 99, (100099 - 99) / 100 = 1000.
    // 95 x 2000 = 190000, + 99 = 190099, % 100 = 99, (190099 - 99) / 100 = 1900.
    expect(rankFor(MEDIAN_PERCENT, 2000)).toBe(1000);
    expect(rankFor(HIGH_PERCENT, 2000)).toBe(1900);
  });

  it("throws on an empty list", () => {
    expect(() => valueAtPercent([], MEDIAN_PERCENT)).toThrow(RangeError);
    expect(() => valueAtPercent([], MEDIAN_PERCENT)).toThrow("sim:empty-list");
  });

  it("pins the two percent constants", () => {
    // The English and Bengali texts of keys trade.sim.result.median and
    // trade.sim.result.high state "half" and "95 of every 100". A change of either
    // constant needs a review of those texts.
    expect(MEDIAN_PERCENT).toBe(50);
    expect(HIGH_PERCENT).toBe(95);
  });
});

describe("simulator figures, hand-worked", () => {
  const sorted = [0, 1, 1, 2, 2, 3, 3, 4, 5, 9];

  it("works the 10-Run figures", () => {
    // Check_Length 3, Net_Stop_Loss 50, Account 10000.
    // Values at least 3: 3, 3, 4, 5, 9, so 5 hits.
    // Hit_Share = 5 x 100 / 10 = 50.
    // High_Streak = 9, Streak_Loss = 9 x 50 = 450.
    // Streak_Loss_Percent = 450 / 10000 x 100 = 4.5.
    const share = hitShare(sorted, 3);
    const loss = streakLoss(9, 50);
    const percent = streakLossPercent(loss, 10000);
    expect(share).toBe(50);
    expect(loss).toBe(450);
    expect(percent).toBe(4.5);
    expect(displayNumber(share, 1)).toBe("50.0");
    expect(displayNumber(loss, 2)).toBe("450.00");
    expect(displayNumber(percent, 2)).toBe("4.50");
  });

  it("summarises the list", () => {
    // Median rank 5 gives 2, high rank 10 gives 9, largest by loop is 9.
    expect(summarise([3, 9, 1, 0, 5, 2, 4, 1, 3, 2])).toEqual({ median: 2, high: 9, max: 9 });
  });

  it("counts a Check_Length equal to Trades_Per_Run", () => {
    // Trades_Per_Run 5, list 0, 5, 5, 3. Values at least 5: two. 2 x 100 / 4 = 50.
    expect(hitShare([0, 5, 5, 3], 5)).toBe(50);
    // No value reaches 5: 0 hits, share 0.
    expect(hitShare([0, 4, 4, 3], 5)).toBe(0);
  });
});

interface Case {
  readonly list: readonly number[];
  readonly trades: number;
  readonly rng: ReturnType<typeof makeRng>;
}

const CASES = 2000;

function* cases(seed: number): Generator<Case> {
  const rng = makeRng(seed);
  for (let i = 0; i < CASES; i += 1) {
    const edge = rng.int(0, 5);
    const winBp = edge === 0 ? 0 : edge === 1 ? 10000 : rng.int(0, 10000);
    const trades = rng.int(1, 200);
    const runs = rng.int(1, 100);
    const list = simulateStreaks(winBp, trades, runs, rng.int(0, 4294967294));
    yield { list, trades, rng };
  }
}

describe("simulator figure properties", () => {
  it("Property 2: Hit_Share is from 0 to 100", { timeout: 120_000 }, () => {
    // Validates: Requirements 5.4, 5.5
    let zero = 0;
    let full = 0;
    let between = 0;
    for (const { list, trades, rng } of cases(2)) {
      const share = hitShare(list, rng.int(1, trades));
      expect(share >= 0 && share <= 100).toBe(true);
      if (share === 0) zero += 1;
      else if (share === 100) full += 1;
      else between += 1;
    }
    expect(zero).toBeGreaterThan(0);
    expect(full).toBeGreaterThan(0);
    expect(between).toBeGreaterThan(0);
  });

  it("Property 3: High_Streak is at least Median_Streak", { timeout: 120_000 }, () => {
    // Validates: Requirements 4.2, 4.3, 4.4
    let equal = 0;
    let above = 0;
    for (const { list } of cases(3)) {
      const s = summarise(list);
      expect(s.high >= s.median).toBe(true);
      if (s.high === s.median) equal += 1;
      else above += 1;
    }
    expect(equal).toBeGreaterThan(0);
    expect(above).toBeGreaterThan(0);
  });

  it("Property 4: Max_Streak is at least High_Streak", { timeout: 120_000 }, () => {
    // Validates: Requirements 4.4, 5.2, 5.3
    let equal = 0;
    let above = 0;
    for (const { list } of cases(4)) {
      const s = summarise(list);
      expect(s.max >= s.high).toBe(true);
      if (s.max === s.high) equal += 1;
      else above += 1;
    }
    expect(equal).toBeGreaterThan(0);
    expect(above).toBeGreaterThan(0);
  });

  it("Property 5: Hit_Share does not rise when Check_Length rises", { timeout: 120_000 }, () => {
    // Validates: Requirements 5.4, 5.5
    let same = 0;
    let lower = 0;
    for (const { list, trades, rng } of cases(5)) {
      const a = rng.int(1, trades);
      const b = rng.int(a, trades);
      const shareA = hitShare(list, a);
      const shareB = hitShare(list, b);
      expect(shareA >= shareB).toBe(true);
      if (shareA === shareB) same += 1;
      else lower += 1;
    }
    expect(same).toBeGreaterThan(0);
    expect(lower).toBeGreaterThan(0);
  });
});
