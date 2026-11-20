import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import { calculateCosts, type ChargeLine } from "../../apps/trade-checker/src/costs";
import { indiaLines } from "../../apps/trade-checker/src/india";
import type { Settings } from "../../apps/trade-checker/src/settings";

function money(x: number): string {
  return displayNumber(x, 2);
}

// Buy value 400,000 (400 shares at 1,000). Sell value 440,000 (400 shares at 1,100).
const BUY_VALUE = 400000;
const SELL_VALUE = 440000;

const ZERO_SETTINGS: Settings = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 };
const TEST_SETTINGS: Settings = { indiaBrokerage: 20, indiaDpCharge: 20, usCommission: 0 };
const TEST_SETTINGS_DP_ONLY: Settings = { indiaBrokerage: 0, indiaDpCharge: 20, usCommission: 0 };

function lineOf(lines: ChargeLine[], charge: string): ChargeLine {
  const found = lines.find((line) => line.charge === charge);
  if (found === undefined) {
    throw new Error("line-missing:" + charge);
  }
  return found;
}

describe("India STT", () => {
  it("ETF buy STT is kept as a zero line", () => {
    // ETF buy rate is 0%: 400,000 × 0 ÷ 100 = 0
    const line = lineOf(indiaLines("india-etf-delivery", "buy", BUY_VALUE, ZERO_SETTINGS), "stt");
    expect(money(line.amount)).toBe("0.00");
  });

  it("ETF sell STT on 440,000", () => {
    // 440,000 × 0.001 ÷ 100 = 4.4
    const line = lineOf(indiaLines("india-etf-delivery", "sell", SELL_VALUE, ZERO_SETTINGS), "stt");
    expect(money(line.amount)).toBe("4.40");
  });

  it("stock STT on both sides", () => {
    // buy: 400,000 × 0.1 ÷ 100 = 400
    // sell: 440,000 × 0.1 ÷ 100 = 440
    const buy = lineOf(indiaLines("india-stock-delivery", "buy", BUY_VALUE, ZERO_SETTINGS), "stt");
    const sell = lineOf(
      indiaLines("india-stock-delivery", "sell", SELL_VALUE, ZERO_SETTINGS),
      "stt",
    );
    expect(money(buy.amount)).toBe("400.00");
    expect(money(sell.amount)).toBe("440.00");
  });
});

describe("India exchange transaction charge", () => {
  it("on the buy value 400,000", () => {
    // 400,000 × 0.00307 ÷ 100 = 12.28
    const line = lineOf(
      indiaLines("india-stock-delivery", "buy", BUY_VALUE, ZERO_SETTINGS),
      "exchange-txn",
    );
    expect(money(line.amount)).toBe("12.28");
  });
});

describe("India SEBI turnover fee", () => {
  it("on the sell value 440,000", () => {
    // 440,000 × 0.0001 ÷ 100 = 0.44
    const line = lineOf(
      indiaLines("india-stock-delivery", "sell", SELL_VALUE, ZERO_SETTINGS),
      "sebi-fee",
    );
    expect(money(line.amount)).toBe("0.44");
  });
});

describe("India stamp duty", () => {
  it("on the buy value", () => {
    // 400,000 × 0.015 ÷ 100 = 60
    const line = lineOf(
      indiaLines("india-stock-delivery", "buy", BUY_VALUE, ZERO_SETTINGS),
      "stamp-duty",
    );
    expect(money(line.amount)).toBe("60.00");
  });

  it("has no line on the sell side", () => {
    for (const profile of ["india-stock-delivery", "india-etf-delivery"] as const) {
      const lines = indiaLines(profile, "sell", SELL_VALUE, ZERO_SETTINGS);
      expect(lines.some((line) => line.charge === "stamp-duty")).toBe(false);
    }
  });

  it("is the same for an ETF as for a stock", () => {
    const stock = lineOf(
      indiaLines("india-stock-delivery", "buy", BUY_VALUE, ZERO_SETTINGS),
      "stamp-duty",
    );
    const etf = lineOf(
      indiaLines("india-etf-delivery", "buy", BUY_VALUE, ZERO_SETTINGS),
      "stamp-duty",
    );
    expect(money(etf.amount)).toBe(money(stock.amount));
    expect(etf.amount).toBe(stock.amount);
  });
});

describe("India DP charge", () => {
  it("is one flat sell line from the setting", () => {
    // setting 20 gives 20, whatever the value
    for (const profile of ["india-stock-delivery", "india-etf-delivery"] as const) {
      const lines = indiaLines(profile, "sell", SELL_VALUE, TEST_SETTINGS);
      const dp = lines.filter((line) => line.charge === "dp-charge");
      expect(dp).toHaveLength(1);
      expect(money(dp[0]!.amount)).toBe("20.00");
    }
  });

  it("has no line on the buy side", () => {
    for (const profile of ["india-stock-delivery", "india-etf-delivery"] as const) {
      const lines = indiaLines(profile, "buy", BUY_VALUE, TEST_SETTINGS);
      expect(lines.some((line) => line.charge === "dp-charge")).toBe(false);
    }
  });

  it("is the same for double the share count", () => {
    // double the shares at the same price doubles the value; the line stays 20
    const single = lineOf(
      indiaLines("india-stock-delivery", "sell", SELL_VALUE, TEST_SETTINGS),
      "dp-charge",
    );
    const double = lineOf(
      indiaLines("india-stock-delivery", "sell", SELL_VALUE * 2, TEST_SETTINGS),
      "dp-charge",
    );
    expect(money(double.amount)).toBe(money(single.amount));
  });
});

describe("India brokerage and GST", () => {
  it("brokerage 20 gives 20 on each side", () => {
    for (const side of ["buy", "sell"] as const) {
      const value = side === "buy" ? BUY_VALUE : SELL_VALUE;
      const line = lineOf(indiaLines("india-stock-delivery", side, value, TEST_SETTINGS), "brokerage");
      expect(money(line.amount)).toBe("20.00");
    }
  });

  it("GST is a percent of brokerage + exchange charge + SEBI fee, unrounded", () => {
    // sell: brokerage 20, exchange 440,000 × 0.00307 ÷ 100 = 13.5080, SEBI 0.44
    //   sum 20 + 13.5080 + 0.44 = 33.948
    //   GST = 33.948 × 18 ÷ 100 = 6.11064, shown as 6.11
    // buy: brokerage 20, exchange 12.28, SEBI 400,000 × 0.0001 ÷ 100 = 0.4
    //   sum 20 + 12.28 + 0.4 = 32.68
    //   GST = 32.68 × 18 ÷ 100 = 5.8824, shown as 5.88
    const sell = lineOf(indiaLines("india-stock-delivery", "sell", SELL_VALUE, TEST_SETTINGS), "gst");
    const buy = lineOf(indiaLines("india-stock-delivery", "buy", BUY_VALUE, TEST_SETTINGS), "gst");
    expect(money(sell.amount)).toBe("6.11");
    expect(money(buy.amount)).toBe("5.88");
    expect(money(sell.basis)).toBe("33.95");
  });
});

describe("India line order, rate ids and basis", () => {
  it("buy side order", () => {
    for (const profile of ["india-stock-delivery", "india-etf-delivery"] as const) {
      const lines = indiaLines(profile, "buy", BUY_VALUE, TEST_SETTINGS);
      expect(lines.map((line) => line.charge)).toEqual([
        "brokerage",
        "stt",
        "exchange-txn",
        "sebi-fee",
        "gst",
        "stamp-duty",
      ]);
      expect(lines.every((line) => line.side === "buy")).toBe(true);
    }
  });

  it("sell side order", () => {
    for (const profile of ["india-stock-delivery", "india-etf-delivery"] as const) {
      const lines = indiaLines(profile, "sell", SELL_VALUE, TEST_SETTINGS);
      expect(lines.map((line) => line.charge)).toEqual([
        "brokerage",
        "stt",
        "exchange-txn",
        "sebi-fee",
        "gst",
        "dp-charge",
      ]);
      expect(lines.every((line) => line.side === "sell")).toBe(true);
    }
  });

  it("rate ids of each line", () => {
    const buy = indiaLines("india-etf-delivery", "buy", BUY_VALUE, TEST_SETTINGS);
    expect(buy.map((line) => line.rateIds)).toEqual([
      [],
      ["india-etf-delivery.buy.stt"],
      ["india-etf-delivery.buy.exchange-txn"],
      ["india-etf-delivery.buy.sebi-fee"],
      ["india-etf-delivery.buy.gst"],
      ["india-etf-delivery.buy.stamp-duty"],
    ]);
    const sell = indiaLines("india-stock-delivery", "sell", SELL_VALUE, TEST_SETTINGS);
    expect(sell.map((line) => line.rateIds)).toEqual([
      [],
      ["india-stock-delivery.sell.stt"],
      ["india-stock-delivery.sell.exchange-txn"],
      ["india-stock-delivery.sell.sebi-fee"],
      ["india-stock-delivery.sell.gst"],
      [],
    ]);
  });

  it("basis and basis kind of each line", () => {
    // flat lines have basis 1 order; percent lines have the value;
    // GST has the sum of brokerage, exchange charge and SEBI fee
    const lines = indiaLines("india-stock-delivery", "buy", BUY_VALUE, ZERO_SETTINGS);
    expect(lines.map((line) => line.basisKind)).toEqual([
      "orders",
      "value",
      "value",
      "value",
      "charges",
      "value",
    ]);
    expect(lines[0]!.basis).toBe(1);
    expect(lines[1]!.basis).toBe(BUY_VALUE);
    expect(lines[2]!.basis).toBe(BUY_VALUE);
    expect(lines[3]!.basis).toBe(BUY_VALUE);
    expect(lines[5]!.basis).toBe(BUY_VALUE);
    // brokerage 0 + exchange 12.28 + SEBI 0.4 = 12.68
    expect(money(lines[4]!.basis)).toBe("12.68");

    const sell = indiaLines("india-etf-delivery", "sell", SELL_VALUE, TEST_SETTINGS);
    expect(sell[5]!.basisKind).toBe("orders");
    expect(sell[5]!.basis).toBe(1);
  });
});

describe("India round trip through calculateCosts", () => {
  function sumOfCharge(lines: readonly ChargeLine[], charge: string): number {
    let total = 0;
    for (const line of lines) {
      if (line.charge === charge) {
        total += line.amount;
      }
    }
    return total;
  }

  it("fixture: 400 shares bought at 1,000 and sold at 1,100", () => {
    // STT: 400,000 × 0.1% = 400 and 440,000 × 0.1% = 440, so 840
    // exchange: (400,000 + 440,000) × 0.00307% = 25.788
    // SEBI: 840,000 × 0.0001% = 0.84
    // GST: 18% × (0 + 25.788 + 0.84) = 4.79304
    // stamp: 400,000 × 0.015% = 60
    // total: 840 + 25.788 + 0.84 + 4.79304 + 60 = 931.42104
    const result = calculateCosts("india-stock-delivery", ZERO_SETTINGS, 400, 1000, 1100);
    if (!result.ok) {
      throw new Error("expected-ok");
    }
    expect(money(sumOfCharge(result.lines, "stt"))).toBe("840.00");
    expect(money(sumOfCharge(result.lines, "exchange-txn"))).toBe("25.79");
    expect(money(sumOfCharge(result.lines, "sebi-fee"))).toBe("0.84");
    expect(money(sumOfCharge(result.lines, "gst"))).toBe("4.79");
    expect(money(sumOfCharge(result.lines, "stamp-duty"))).toBe("60.00");
    expect(money(result.roundTripTotal)).toBe("931.42");
    expect(displayNumber(result.roundTripTotal, 5)).toBe("931.42104");
  });

  it("DP charge from the setting is one flat sell line", () => {
    // Setting 20 gives one DP line of 20 on the sell side and none on the buy side.
    // Round trip with the fixture: 931.42104 + 20 = 951.42104, shown as 951.42.
    const result = calculateCosts("india-stock-delivery", TEST_SETTINGS_DP_ONLY, 400, 1000, 1100);
    if (!result.ok) {
      throw new Error("expected-ok");
    }
    const dp = result.lines.filter((line) => line.charge === "dp-charge");
    expect(dp).toHaveLength(1);
    expect(dp[0]!.side).toBe("sell");
    expect(money(dp[0]!.amount)).toBe("20.00");
    expect(money(result.roundTripTotal)).toBe("951.42");
  });
});
