import { describe, expect, it } from "vitest";
import { parseAnswer } from "skeleton";
import { winBasisPoints } from "../../apps/trade-checker/src/simulator/win-rate";

describe("winBasisPoints", () => {
  it("cuts off to a whole step, never rounds to nearest", () => {
    // 55.559 has digits 55559 and scale 3: 55559 * 100 / 1000 = 5555.9, cut off to 5555.
    expect(winBasisPoints(55.559)).toBe(5555);
  });

  it("gives whole results for whole percents", () => {
    // 40 * 100 = 4000. 100 * 100 = 10000. 0 * 100 = 0.
    expect(winBasisPoints(40)).toBe(4000);
    expect(winBasisPoints(100)).toBe(10000);
    expect(winBasisPoints(0)).toBe(0);
  });

  it("gives 0 for very small values typed as text", () => {
    // 0.0000001 prints as 1e-7: units 1, scale 7, so 1 * 100 / 10^7 is cut off to 0.
    // 0.00001 has units 1, scale 5, so 1 * 100 / 10^5 is cut off to 0.
    for (const text of ["0.0000001", "0.00001"]) {
      const read = parseAnswer(text);
      expect(read.ok).toBe(true);
      if (read.ok) expect(winBasisPoints(read.value)).toBe(0);
    }
  });

  it("reads every two-decimal text from 0.00 to 100.00 as the digits without the point", () => {
    for (let i = 0; i <= 10000; i++) {
      const hundreds = (i - (i % 100)) / 100;
      const rest = i % 100;
      const text = String(hundreds) + "." + (rest < 10 ? "0" : "") + String(rest);
      const read = parseAnswer(text);
      expect(read.ok, text).toBe(true);
      if (read.ok) expect(winBasisPoints(read.value), text).toBe(i);
    }
  });
});
