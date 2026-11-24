import { describe, expect, it } from "vitest";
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
