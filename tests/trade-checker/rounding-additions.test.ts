import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import {
  MAX_EXACT_WHOLE,
  compareDecimal,
  decimalPlaces,
  floorCents,
  floorDivide,
  gridCentsToPrice,
  numberToCents,
  subtractDecimal,
  toDecimal,
  wholeToNumber,
} from "../../apps/trade-checker/src/rounding";

describe("floorDivide", () => {
  it("5000 / 50 = 100", () => {
    // Working: 5000 / 50 = 100 exactly.
    expect(floorDivide(toDecimal(5000), toDecimal(50))).toBe(100n);
  });

  it("500000 / 1000 = 500 on decimals", () => {
    // Working: 500000.0 has units 5000000 scale 1; 1000.00 style scale differs.
    // 500000 / 1000 = 500 exactly, whatever the scales.
    expect(floorDivide(toDecimal(500000), toDecimal(1000))).toBe(500n);
    expect(floorDivide(toDecimal(500000.5), toDecimal(1000.5))).toBe(499n);
  });

  it("floors a value just below a whole number", () => {
    // Working: 99.99 / 1 = 99.99, floor 99.
    expect(floorDivide(toDecimal(99.99), toDecimal(1))).toBe(99n);
  });
});

describe("compareDecimal and subtractDecimal", () => {
  it("compares across scales", () => {
    // Working: 1.5 = 15 / 10 and 1.50 = 150 / 100 are equal; 1.25 < 1.5.
    expect(compareDecimal({ units: 15n, scale: 1n }, { units: 150n, scale: 2n })).toBe(0);
    expect(compareDecimal(toDecimal(1.25), toDecimal(1.5))).toBe(-1);
    expect(compareDecimal(toDecimal(2), toDecimal(1.5))).toBe(1);
  });

  it("subtracts exactly", () => {
    // Working: 1.5 - 0.25 = 1.25 = 125 / 100.
    const d = subtractDecimal(toDecimal(1.5), toDecimal(0.25));
    expect(compareDecimal(d, toDecimal(1.25))).toBe(0);
  });

  it("throws when the result would be negative", () => {
    expect(() => subtractDecimal(toDecimal(1), toDecimal(2))).toThrow(RangeError);
  });
});

describe("floorCents", () => {
  it("floors 100.005 dollars to 10000 cents", () => {
    // Working: 100.005 * 100 = 10000.5, floor 10000.
    expect(floorCents(toDecimal(100.005))).toBe(10000n);
  });

  it("keeps 100 dollars at 10000 cents", () => {
    expect(floorCents(toDecimal(100))).toBe(10000n);
  });
});

describe("wholeToNumber", () => {
  it("accepts the limit", () => {
    expect(wholeToNumber(MAX_EXACT_WHOLE)).toBe(9007199254740991);
  });

  it("rejects the next value", () => {
    expect(() => wholeToNumber(MAX_EXACT_WHOLE + 1n)).toThrow("whole-too-large");
  });
});

describe("numberToCents and gridCentsToPrice", () => {
  it("reads a whole number of cents", () => {
    expect(numberToCents(100223)).toBe(100223n);
    expect(() => numberToCents(1.5)).toThrow(RangeError);
  });

  it("100223 cents is 1002.23 dollars", () => {
    // Working: 100223 / 100 = 1002 remainder 23, so 1002.23.
    expect(displayNumber(gridCentsToPrice(100223), 2)).toBe("1002.23");
  });
});

describe("decimalPlaces", () => {
  it("counts digits after the point", () => {
    expect(decimalPlaces(100)).toBe(0);
    expect(decimalPlaces(1002.23)).toBe(2);
    expect(decimalPlaces(0.000123)).toBe(6);
  });
});
