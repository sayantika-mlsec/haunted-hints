import { describe, expect, it } from "vitest";
import { calculateCosts } from "../../apps/trade-checker/src/costs";
import { checkInputs } from "../../apps/trade-checker/src/validate-input";
import { makePosition } from "./helpers/position";

const GOOD_SETTINGS = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 };
const BAD_NUMBERS: readonly unknown[] = [
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  0,
  -1,
  "text",
];

const GOOD = makePosition({
  profile: "us-stock-etf",
  shares: 10,
  buyPrice: 100,
  sellPrice: 110,
});

function runWith(p: ReturnType<typeof makePosition>, settings: unknown) {
  return checkInputs(p.profile, settings, p.shares, p.buyPrice, p.sellPrice);
}

function run(p: ReturnType<typeof makePosition>) {
  return runWith(p, GOOD_SETTINGS);
}

function errorsOf(result: ReturnType<typeof checkInputs>) {
  if (result.ok) {
    throw new Error("expected-errors");
  }
  return result.errors;
}

describe("input checks", () => {
  it("accepts a good position", () => {
    const result = run(GOOD);
    expect(result.ok).toBe(true);
  });

  it("reports profile-unknown at its path", () => {
    const errors = errorsOf(run(makePosition({ ...GOOD, profile: "mars" })));
    expect(errors).toEqual([{ code: "profile-unknown", path: "$.profile" }]);
  });

  it("reports setting-invalid at the field path", () => {
    const errors = errorsOf(runWith(GOOD, { ...GOOD_SETTINGS, indiaDpCharge: -1 }));
    expect(errors).toEqual([{ code: "setting-invalid", path: "$.settings.indiaDpCharge" }]);
  });

  it("reports settings-invalid for null, a number and an array", () => {
    for (const bad of [null, 5, []]) {
      expect(errorsOf(runWith(GOOD, bad))).toEqual([{ code: "settings-invalid", path: "$.settings" }]);
    }
  });

  it("reports shares-invalid for each bad value", () => {
    for (const bad of BAD_NUMBERS) {
      const errors = errorsOf(run(makePosition({ ...GOOD, shares: bad })));
      expect(errors).toEqual([{ code: "shares-invalid", path: "$.shares" }]);
    }
  });

  it("reports buy-price-invalid for each bad value", () => {
    for (const bad of BAD_NUMBERS) {
      const errors = errorsOf(run(makePosition({ ...GOOD, buyPrice: bad })));
      expect(errors).toEqual([{ code: "buy-price-invalid", path: "$.buyPrice" }]);
    }
  });

  it("reports sell-price-invalid for each bad value", () => {
    for (const bad of BAD_NUMBERS) {
      const errors = errorsOf(run(makePosition({ ...GOOD, sellPrice: bad })));
      expect(errors).toEqual([{ code: "sell-price-invalid", path: "$.sellPrice" }]);
    }
  });

  it("reports value-not-finite at the path of the price that overflows", () => {
    const hugeShares = 1e200;
    const hugePrice = 1e200;
    const buy = errorsOf(run(makePosition({ ...GOOD, shares: hugeShares, buyPrice: hugePrice, sellPrice: 1 })));
    expect(buy).toEqual([{ code: "value-not-finite", path: "$.buyPrice" }]);
    const sell = errorsOf(run(makePosition({ ...GOOD, shares: hugeShares, buyPrice: 1, sellPrice: hugePrice })));
    expect(sell).toEqual([{ code: "value-not-finite", path: "$.sellPrice" }]);
  });

  it("gives all errors in argument order", () => {
    const result = checkInputs(
      "mars",
      { indiaBrokerage: -1, indiaDpCharge: 0, usCommission: Number.NaN },
      0,
      -1,
      "x",
    );
    expect(errorsOf(result)).toEqual([
      { code: "profile-unknown", path: "$.profile" },
      { code: "setting-invalid", path: "$.settings.indiaBrokerage" },
      { code: "setting-invalid", path: "$.settings.usCommission" },
      { code: "shares-invalid", path: "$.shares" },
      { code: "buy-price-invalid", path: "$.buyPrice" },
      { code: "sell-price-invalid", path: "$.sellPrice" },
    ]);
  });

  // Worked example: a bad profile and a negative sell price, everything else good.
  // The list is profile-unknown, then sell-price-invalid.
  it("lists a bad profile before a bad sell price", () => {
    const errors = errorsOf(run(makePosition({ ...GOOD, profile: "mars", sellPrice: -1 })));
    expect(errors.map((e) => e.code)).toEqual(["profile-unknown", "sell-price-invalid"]);
  });

  it("accepts a fractional share count", () => {
    const result = run(makePosition({ ...GOOD, shares: 1 / 2 }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input.shares).toBe(1 / 2);
    }
  });

  it("does not modify its arguments", () => {
    const settings = { ...GOOD_SETTINGS };
    const bad = { ...GOOD, profile: "mars" };
    const before = JSON.stringify({ settings, bad });
    const copy: unknown = JSON.parse(before);
    runWith(makePosition(bad), settings);
    expect(JSON.stringify({ settings, bad })).toBe(before);
    expect({ settings, bad }).toEqual(copy);
  });
});

describe("input errors through calculateCosts", () => {
  const cases: readonly (readonly [string, unknown, unknown, unknown, unknown, unknown])[] = [
    ["bad profile", "mars", GOOD_SETTINGS, 10, 100, 110],
    ["null settings", "us-stock-etf", null, 10, 100, 110],
    ["array settings", "us-stock-etf", [], 10, 100, 110],
    ["bad setting", "us-stock-etf", { ...GOOD_SETTINGS, usCommission: -1 }, 10, 100, 110],
    ["NaN shares", "us-stock-etf", GOOD_SETTINGS, Number.NaN, 100, 110],
    ["zero buy price", "us-stock-etf", GOOD_SETTINGS, 10, 0, 110],
    ["string sell price", "us-stock-etf", GOOD_SETTINGS, 10, 100, "x"],
    ["overflowing value", "us-stock-etf", GOOD_SETTINGS, 1e200, 1e200, 1],
    ["everything bad", "mars", { indiaBrokerage: -1 }, 0, -1, "x"],
  ];

  it("returns not ok with the same errors as checkInputs and never throws", () => {
    for (const [, profile, settings, shares, buyPrice, sellPrice] of cases) {
      const expected = checkInputs(profile, settings, shares, buyPrice, sellPrice);
      expect(expected.ok).toBe(false);
      const result = calculateCosts(profile, settings, shares, buyPrice, sellPrice);
      expect(result.ok).toBe(false);
      if (!result.ok && !expected.ok) {
        expect(result.errors).toEqual(expected.errors);
      }
    }
  });

  it("does not throw for the bad values of the earlier cases", () => {
    for (const bad of BAD_NUMBERS) {
      expect(() => calculateCosts("us-stock-etf", GOOD_SETTINGS, bad, bad, bad)).not.toThrow();
    }
  });

  it("takes exactly five parameters", () => {
    expect(calculateCosts.length).toBe(5);
  });
});
