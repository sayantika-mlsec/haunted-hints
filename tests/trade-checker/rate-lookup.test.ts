import { describe, expect, it } from "vitest";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import { isFiniteNumber } from "../../apps/trade-checker/src/finite";
import { rateId, rateOf, type RateId } from "../../apps/trade-checker/src/rate-lookup";

describe("rateOf", () => {
  it("returns the entry whose id equals its argument for every id of the rate file", () => {
    expect(RATE_ENTRIES.length).toBeGreaterThan(0);
    for (const entry of RATE_ENTRIES) {
      const found = rateOf(entry.id);
      expect(found.id).toBe(entry.id);
      expect(found.value).toBe(entry.value);
    }
  });

  it("builds the id from market, side and slug and finds the India stock sell STT entry", () => {
    const id = rateId("india-stock-delivery", "sell", "stt");
    expect(id).toBe("india-stock-delivery.sell.stt");
    const expected = RATE_ENTRIES.find((e) => e.id === "india-stock-delivery.sell.stt");
    expect(expected).toBeDefined();
    expect(rateOf(id).id).toBe("india-stock-delivery.sell.stt");
    expect(rateOf(id).value).toBe(expected?.value);
    expect(rateOf(id).market).toBe("india-stock-delivery");
    expect(rateOf(id).side).toBe("sell");
  });

  it("throws the single-token message for an absent id", () => {
    const absent = "no-market.buy.nothing" as unknown as RateId;
    expect(() => rateOf(absent)).toThrow(Error);
    expect(() => rateOf(absent)).toThrow("rate-missing:no-market.buy.nothing");
    let message = "";
    try {
      rateOf(absent);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toBe("rate-missing:" + absent);
    expect(message.includes(" ")).toBe(false);
  });

  it("returns a frozen entry that cannot be changed", () => {
    const entry = rateOf(rateId("india-stock-delivery", "sell", "stt"));
    const before = entry.value;
    expect(Object.isFrozen(entry)).toBe(true);
    const writable = entry as { value: number };
    expect(() => {
      writable.value = before + 1;
    }).toThrow(TypeError);
    expect(rateOf(rateId("india-stock-delivery", "sell", "stt")).value).toBe(before);
  });

  it("rejects ids that do not exist, at type level", () => {
    const neverCalled = () => {
      // @ts-expect-error a US buy-side STT entry does not exist
      rateOf(rateId("us-stock-etf", "buy", "stt"));
      // @ts-expect-error a plain string is not a RateId
      rateOf("not-an-id");
    };
    expect(typeof neverCalled).toBe("function");
  });
});

describe("isFiniteNumber", () => {
  it("is true for zero, a negative number and a decimal", () => {
    expect(isFiniteNumber(0)).toBe(true);
    expect(isFiniteNumber(-3)).toBe(true);
    expect(isFiniteNumber(2 / 4)).toBe(true);
  });

  it("is false for NaN, the infinities, a string, null and undefined", () => {
    expect(isFiniteNumber(NaN)).toBe(false);
    expect(isFiniteNumber(Infinity)).toBe(false);
    expect(isFiniteNumber(-Infinity)).toBe(false);
    expect(isFiniteNumber("1")).toBe(false);
    expect(isFiniteNumber(null)).toBe(false);
    expect(isFiniteNumber(undefined)).toBe(false);
  });
});
