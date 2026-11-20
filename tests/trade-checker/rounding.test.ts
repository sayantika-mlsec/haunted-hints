import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import {
  centsToDollars,
  ceilCents,
  exactCents,
  finraFeeCents,
  finraFeeDollars,
  multiplyDecimal,
  secFeeCents,
  secFeeDollars,
  toDecimal,
} from "../../apps/trade-checker/src/rounding";

// Rates are built from integers, so no rate literal is written in this file.
function ratio(numerator: number, denominator: number): number {
  return numerator / denominator;
}

const SEC_RATE = ratio(206, 10); // 20.6 dollars per 1,000,000 dollars
const SEC_MIN = ratio(1, 100); // one cent
const FINRA_RATE = ratio(195, 1000000); // 0.000195 dollars per share
const FINRA_MIN = ratio(1, 100); // one cent
const FINRA_MAX = ratio(979, 100); // 9.79 dollars

function money(x: number): string {
  return displayNumber(x, 2);
}

describe("toDecimal", () => {
  it("reads 1e-7 as units 1, scale 7", () => {
    // "1e-7": mantissa 1, exponent -7, scale 0 + 7 = 7
    expect(toDecimal(1e-7)).toEqual({ units: 1n, scale: 7n });
  });

  it("reads 1.5e-7 as units 15, scale 8", () => {
    // "1.5e-7": digits 15, scale 1 + 7 = 8
    expect(toDecimal(1.5e-7)).toEqual({ units: 15n, scale: 8n });
  });

  it("reads 1e21 as 10^21 with scale 0", () => {
    // "1e+21": scale 0 - 21 = -21, so units 1 x 10^21
    expect(toDecimal(1e21)).toEqual({ units: 10n ** 21n, scale: 0n });
  });

  it("reads 123.45 as units 12345, scale 2", () => {
    expect(toDecimal(123.45)).toEqual({ units: 12345n, scale: 2n });
  });

  it("reads 0 as units 0, scale 0", () => {
    expect(toDecimal(0)).toEqual({ units: 0n, scale: 0n });
  });

  it("reads the smallest double as units 5, scale 324", () => {
    expect(toDecimal(5e-324)).toEqual({ units: 5n, scale: 324n });
  });

  it("throws RangeError for a negative number, NaN and Infinity", () => {
    for (const bad of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => toDecimal(bad)).toThrow(RangeError);
      expect(() => toDecimal(bad)).toThrow("decimal-out-of-domain");
    }
  });
});

describe("multiplyDecimal, ceilCents and exactCents", () => {
  it("multiplies units and adds scales", () => {
    // 1.5 x 0.25 = 0.375: units 15 x 25 = 375, scale 1 + 2 = 3
    expect(multiplyDecimal(toDecimal(1.5), toDecimal(0.25))).toEqual({ units: 375n, scale: 3n });
  });

  it("raises a fraction of a cent to the next cent", () => {
    // 0.206 dollars = 20.6 cents, up to 21
    expect(ceilCents({ units: 206n, scale: 3n }, 0n)).toBe(21n);
  });

  it("does not raise a whole number of cents", () => {
    // 1.03 dollars = 103 cents exactly
    expect(ceilCents({ units: 103n, scale: 2n }, 0n)).toBe(103n);
  });

  it("returns the cents of a whole-cent amount", () => {
    // 9.79 dollars = 979 cents
    expect(exactCents(toDecimal(FINRA_MAX))).toBe(979n);
  });

  it("throws RangeError for half a cent", () => {
    // 0.005 dollars = 0.5 cent
    expect(() => exactCents(toDecimal(ratio(5, 1000)))).toThrow(RangeError);
    expect(() => exactCents(toDecimal(ratio(5, 1000)))).toThrow("cents-not-whole");
  });
});

describe("centsToDollars", () => {
  it("converts cents to dollars through decimal text", () => {
    // 103 cents: whole 1, rest 03, text "1.03"
    expect(money(centsToDollars(103n))).toBe("1.03");
    // 5 cents: whole 0, rest 05, text "0.05"
    expect(money(centsToDollars(5n))).toBe("0.05");
    expect(money(centsToDollars(0n))).toBe("0.00");
    expect(centsToDollars(103n)).toBe(1.03);
    expect(centsToDollars(5n)).toBe(0.05);
    expect(centsToDollars(0n)).toBe(0);
  });
});

describe("SEC fee", () => {
  it("is exactly 103 cents for 500 shares at 100, not 104", () => {
    // 500 x 100 x 206 = 10,300,000; scale 1; divide by 10^(1 + 6) = 10,000,000
    // 10,300,000 x 100 / 10,000,000 = 103 exactly, so no raise
    expect(secFeeCents(500, 100, SEC_RATE, SEC_MIN)).toBe(103n);
    expect(money(secFeeDollars(500, 100, SEC_RATE, SEC_MIN))).toBe("1.03");
  });

  it("raises 20.6 cents to 21 at a value of 10,000", () => {
    // 100 x 100 x 206 = 2,060,000; x 100 / 10^7 = 20.6; ceiling 21
    expect(money(secFeeDollars(100, 100, SEC_RATE, SEC_MIN))).toBe("0.21");
  });

  it("gives one cent at a value of 100", () => {
    // 1 x 100 x 206 = 20,600; x 100 / 10^7 = 0.206; ceiling 1
    expect(money(secFeeDollars(1, 100, SEC_RATE, SEC_MIN))).toBe("0.01");
  });

  it("is exact for shares of 10^21 at a price of 1", () => {
    // 10^21 x 1 x 206 = 206 x 10^21; scale 1; x 100 / 10^7 = 2.06 x 10^18
    expect(secFeeCents(1e21, 1, SEC_RATE, SEC_MIN)).toBe(2060000000000000000n);
  });

  it("applies a larger minimum", () => {
    // minimum 5 cents beats the raised 1 cent
    expect(secFeeCents(1, 100, SEC_RATE, ratio(5, 100))).toBe(5n);
  });
});

describe("FINRA fee", () => {
  it("raises 19.5 cents to 20 at 1,000 shares", () => {
    // 1000 x 195 = 195,000; scale 6; x 100 / 10^6 = 19.5; ceiling 20
    expect(money(finraFeeDollars(1000, FINRA_RATE, FINRA_MIN, FINRA_MAX))).toBe("0.20");
  });

  it("gives one cent at 1 share", () => {
    // 195 x 100 / 10^6 = 0.0195; ceiling 1
    expect(money(finraFeeDollars(1, FINRA_RATE, FINRA_MIN, FINRA_MAX))).toBe("0.01");
  });

  it("is capped at the maximum for 100,000 shares", () => {
    // 100,000 x 195 = 19,500,000; x 100 / 10^6 = 1950 cents, above the 979 maximum
    expect(finraFeeCents(100000, FINRA_RATE, FINRA_MIN, FINRA_MAX)).toBe(979n);
    expect(money(finraFeeDollars(100000, FINRA_RATE, FINRA_MIN, FINRA_MAX))).toBe("9.79");
  });

  it("applies a larger minimum", () => {
    expect(finraFeeCents(1, FINRA_RATE, ratio(5, 100), FINRA_MAX)).toBe(5n);
  });
});
