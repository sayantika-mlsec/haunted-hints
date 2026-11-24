import { describe, expect, it } from "vitest";
import { MAX_TRADES_PER_RUN } from "../../apps/trade-checker/src/simulator/constants";
import { validateSimInput } from "../../apps/trade-checker/src/simulator/validate";

const codes = (trades: number, checkLength: number): string[] =>
  validateSimInput(trades, checkLength).map((e) => e.code);

describe("validateSimInput", () => {
  it("gives no entry for a valid pair", () => {
    expect(codes(100, 5)).toEqual([]);
    expect(codes(1, 1)).toEqual([]);
    expect(codes(MAX_TRADES_PER_RUN, MAX_TRADES_PER_RUN)).toEqual([]);
  });

  it("flags Trades_Per_Run of 0, 1001, 2.5 and NaN", () => {
    for (const trades of [0, MAX_TRADES_PER_RUN + 1, 2.5, Number.NaN]) {
      expect(codes(trades, 1)).toEqual(["sim:trades-invalid"]);
    }
  });

  it("flags Check_Length of 0, above Trades_Per_Run, and 2.5", () => {
    expect(codes(10, 0)).toEqual(["sim:streak-invalid"]);
    expect(codes(10, 11)).toEqual(["sim:streak-invalid"]);
    expect(codes(10, 2.5)).toEqual(["sim:streak-invalid"]);
    expect(codes(10, Number.NaN)).toEqual(["sim:streak-invalid"]);
  });

  it("lists the trades error before the streak error", () => {
    expect(codes(0, 0)).toEqual(["sim:trades-invalid", "sim:streak-invalid"]);
  });

  it("with invalid trades, flags Check_Length only when it is not a whole number of at least 1", () => {
    expect(codes(0, 3)).toEqual(["sim:trades-invalid"]);
    expect(codes(2000, 1500)).toEqual(["sim:trades-invalid"]);
    expect(codes(0, 0)).toEqual(["sim:trades-invalid", "sim:streak-invalid"]);
    expect(codes(Number.NaN, 2.5)).toEqual(["sim:trades-invalid", "sim:streak-invalid"]);
  });
});
