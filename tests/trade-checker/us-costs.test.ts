import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import type { ChargeLine } from "../../apps/trade-checker/src/costs";
import type { Settings } from "../../apps/trade-checker/src/settings";
import { usLines } from "../../apps/trade-checker/src/us";
import { makePosition } from "./helpers/position";

function money(x: number): string {
  return displayNumber(x, 2);
}

const ZERO_SETTINGS: Settings = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 };
const TEST_SETTINGS: Settings = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 5 };

function sellLines(shares: number, price: number, settings: Settings): ChargeLine[] {
  const position = makePosition({ profile: "us-stock-etf", shares, buyPrice: price, sellPrice: price });
  const s = position.shares as number;
  const p = position.sellPrice as number;
  return usLines("sell", s, p, s * p, settings);
}

function buyLines(shares: number, price: number, settings: Settings): ChargeLine[] {
  const position = makePosition({ profile: "us-stock-etf", shares, buyPrice: price, sellPrice: price });
  const s = position.shares as number;
  const p = position.buyPrice as number;
  return usLines("buy", s, p, s * p, settings);
}

function lineOf(lines: ChargeLine[], charge: string): ChargeLine {
  const found = lines.find((line) => line.charge === charge);
  if (found === undefined) {
    throw new Error("line-missing:" + charge);
  }
  return found;
}

describe("US SEC fee", () => {
  it("sell value 10,000 rounds up to the next cent", () => {
    // 100 shares at 100 = 10,000. 10,000 × 20.60 ÷ 1,000,000 = 0.206, up to 0.21
    const line = lineOf(sellLines(100, 100, ZERO_SETTINGS), "sec-fee");
    expect(money(line.amount)).toBe("0.21");
  });

  it("sell value 50,000 is exactly 1.03, not 1.04", () => {
    // 500 shares at 100 = 50,000. 50,000 × 20.60 ÷ 1,000,000 = 1.03 exactly, so no raise
    const line = lineOf(sellLines(500, 100, ZERO_SETTINGS), "sec-fee");
    expect(money(line.amount)).toBe("1.03");
    expect(money(line.amount)).not.toBe("1.04");
  });

  it("sell value 100 uses the minimum", () => {
    // 1 share at 100 = 100. 100 × 20.60 ÷ 1,000,000 = 0.00206, up to 0.01 (the minimum)
    const line = lineOf(sellLines(1, 100, ZERO_SETTINGS), "sec-fee");
    expect(money(line.amount)).toBe("0.01");
  });
});

describe("US FINRA fee", () => {
  it("1 share uses the minimum", () => {
    // 1 × 0.000195 = 0.000195, up to 0.01 (the minimum)
    const line = lineOf(sellLines(1, 100, ZERO_SETTINGS), "finra-taf");
    expect(money(line.amount)).toBe("0.01");
  });

  it("1,000 shares round up to the next cent", () => {
    // 1,000 × 0.000195 = 0.195, up to 0.20
    const line = lineOf(sellLines(1000, 100, ZERO_SETTINGS), "finra-taf");
    expect(money(line.amount)).toBe("0.20");
  });

  it("100,000 shares are capped at the maximum", () => {
    // 100,000 × 0.000195 = 19.50, above the cap, so the cap 9.79 applies
    const line = lineOf(sellLines(100000, 100, ZERO_SETTINGS), "finra-taf");
    expect(money(line.amount)).toBe("9.79");
  });
});

describe("US sides", () => {
  it("the buy side has no SEC line and no FINRA line", () => {
    const lines = buyLines(100, 100, TEST_SETTINGS);
    expect(lines.map((line) => line.charge)).toEqual(["commission"]);
  });

  it("a commission of 5 gives 5.00 on each side", () => {
    // flat per order: 5 on the buy side and 5 on the sell side
    expect(money(lineOf(buyLines(100, 100, TEST_SETTINGS), "commission").amount)).toBe("5.00");
    expect(money(lineOf(sellLines(100, 100, TEST_SETTINGS), "commission").amount)).toBe("5.00");
  });

  it("the sell lines are in the order commission, SEC, FINRA", () => {
    const lines = sellLines(100, 100, TEST_SETTINGS);
    expect(lines.map((line) => line.charge)).toEqual(["commission", "sec-fee", "finra-taf"]);
    expect(lines.every((line) => line.side === "sell")).toBe(true);
  });

  it("rate ids and basis kinds follow the design table", () => {
    const lines = sellLines(100, 100, ZERO_SETTINGS);
    expect(lineOf(lines, "commission").rateIds).toEqual([]);
    expect(lineOf(lines, "commission").basisKind).toBe("orders");
    expect(lineOf(lines, "sec-fee").rateIds).toEqual([
      "us-stock-etf.sell.sec-fee",
      "us-stock-etf.sell.sec-fee-min",
    ]);
    expect(lineOf(lines, "sec-fee").basisKind).toBe("value");
    expect(lineOf(lines, "sec-fee").basis).toBe(10000);
    expect(lineOf(lines, "finra-taf").rateIds).toEqual([
      "us-stock-etf.sell.finra-taf",
      "us-stock-etf.sell.finra-taf-max",
      "us-stock-etf.sell.finra-taf-min",
    ]);
    expect(lineOf(lines, "finra-taf").basisKind).toBe("shares");
    expect(lineOf(lines, "finra-taf").basis).toBe(100);
  });
});
