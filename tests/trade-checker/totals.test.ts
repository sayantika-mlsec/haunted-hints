import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import { PROFILES, type Profile, type Side } from "../../apps/trade-checker/fees/types";
import { calculateCosts, type ChargeLine } from "../../apps/trade-checker/src/costs";
import { rateId, rateOf } from "../../apps/trade-checker/src/rate-lookup";
import { makePosition } from "./helpers/position";

function money(x: number): string {
  return displayNumber(x, 2);
}

const ZERO_SETTINGS = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 };
const TEST_SETTINGS = { indiaBrokerage: 20, indiaDpCharge: 20, usCommission: 5 };

function position(profile: Profile, sellPrice: number) {
  return makePosition({ profile, shares: 400, buyPrice: 1000, sellPrice });
}

function run(profile: Profile, settings: unknown, sellPrice: number) {
  const p = position(profile, sellPrice);
  return calculateCosts(p.profile, settings, p.shares, p.buyPrice, p.sellPrice);
}

function linesOf(profile: Profile, settings: unknown, sellPrice: number): readonly ChargeLine[] {
  const result = run(profile, settings, sellPrice);
  if (!result.ok) {
    throw new Error("expected-ok");
  }
  return result.lines;
}

function ids(lines: readonly ChargeLine[], side: Side): string[] {
  return lines.filter((line) => line.side === side).map((line) => line.charge);
}

function sumOf(lines: readonly ChargeLine[], side: Side): number {
  let total = 0;
  for (const line of lines) {
    if (line.side === side) {
      total += line.amount;
    }
  }
  return total;
}

describe("line order", () => {
  it("lists all buy lines, then all sell lines, for each profile", () => {
    for (const profile of PROFILES) {
      const lines = linesOf(profile, TEST_SETTINGS, 1100);
      const sides = lines.map((line) => line.side);
      const firstSell = sides.indexOf("sell");
      expect(firstSell).toBeGreaterThan(0);
      expect(sides.slice(0, firstSell).every((s) => s === "buy")).toBe(true);
      expect(sides.slice(firstSell).every((s) => s === "sell")).toBe(true);
    }
  });

  it("has six lines on each India side", () => {
    for (const profile of ["india-stock-delivery", "india-etf-delivery"] as const) {
      const result = run(profile, TEST_SETTINGS, 1100);
      expect(result.ok).toBe(true);
      const lines = linesOf(profile, TEST_SETTINGS, 1100);
      expect(ids(lines, "buy")).toEqual([
        "brokerage",
        "stt",
        "exchange-txn",
        "sebi-fee",
        "gst",
        "stamp-duty",
      ]);
      expect(ids(lines, "sell")).toEqual([
        "brokerage",
        "stt",
        "exchange-txn",
        "sebi-fee",
        "gst",
        "dp-charge",
      ]);
    }
  });

  it("has the US lines for the US profile", () => {
    const lines = linesOf("us-stock-etf", TEST_SETTINGS, 1100);
    expect(ids(lines, "buy")).toEqual(["commission"]);
    expect(ids(lines, "sell")).toEqual(["commission", "sec-fee", "finra-taf"]);
  });
});

describe("totals", () => {
  it("each side total is the sum of its lines in line order", () => {
    // Example: US sell lines a, b, c give ((0 + a) + b) + c, then buy total + sell total.
    for (const profile of PROFILES) {
      const result = run(profile, TEST_SETTINGS, 1100);
      if (!result.ok) {
        throw new Error("expected-ok");
      }
      expect(result.buySideTotal).toBe(sumOf(result.lines, "buy"));
      expect(result.sellSideTotal).toBe(sumOf(result.lines, "sell"));
      expect(result.roundTripTotal).toBe(result.buySideTotal + result.sellSideTotal);
    }
  });
});

describe("sell price independence", () => {
  it("changing only the sell price keeps the buy lines and the flat lines", () => {
    // The buy value is shares × buy price, so a new sell price cannot reach it.
    // Brokerage, commission and DP charge come from Settings, not from a value.
    for (const profile of PROFILES) {
      const a = run(profile, TEST_SETTINGS, 1100);
      const b = run(profile, TEST_SETTINGS, 1300);
      if (!a.ok || !b.ok) {
        throw new Error("expected-ok");
      }
      expect(b.lines.filter((l) => l.side === "buy")).toEqual(
        a.lines.filter((l) => l.side === "buy"),
      );
      expect(b.buySideTotal).toBe(a.buySideTotal);
      const flat = (lines: readonly ChargeLine[]) =>
        lines.filter(
          (l) => l.charge === "brokerage" || l.charge === "commission" || l.charge === "dp-charge",
        );
      expect(flat(b.lines)).toEqual(flat(a.lines));
      expect(b.roundTripTotal === a.roundTripTotal).toBe(false);
    }
  });
});

describe("Settings flow", () => {
  it("brokerage flows into GST on each side", () => {
    // GST is the GST percent of (brokerage + exchange charge + SEBI fee) of the same side.
    // Brokerage 20 against brokerage 0 adds 18% × 20 = 3.6 to each side's GST.
    const gstRate = rateOf(rateId("india-stock-delivery", "buy", "gst")).value;
    const expected = (20 * gstRate) / 100;
    const base = linesOf("india-stock-delivery", ZERO_SETTINGS, 1100);
    const withBrokerage = linesOf("india-stock-delivery", TEST_SETTINGS, 1100);
    for (const side of ["buy", "sell"] as const) {
      const gstBase = base.find((l) => l.side === side && l.charge === "gst");
      const gstWith = withBrokerage.find((l) => l.side === side && l.charge === "gst");
      expect(money(gstWith!.amount - gstBase!.amount)).toBe(money(expected));
      expect(money(expected)).toBe("3.60");
    }
  });

  it("commission is a flat line on each side", () => {
    // Commission 5 gives 5 on the buy side and 5 on the sell side, whatever the value.
    for (const shares of [10, 400]) {
      const result = calculateCosts("us-stock-etf", TEST_SETTINGS, shares, 1000, 1100);
      if (!result.ok) {
        throw new Error("expected-ok");
      }
      const commission = result.lines.filter((l) => l.charge === "commission");
      expect(commission.map((l) => l.side)).toEqual(["buy", "sell"]);
      expect(commission.map((l) => money(l.amount))).toEqual(["5.00", "5.00"]);
    }
  });
});

describe("result shape", () => {
  it("carries no text beyond ids", () => {
    for (const profile of PROFILES) {
      const result = run(profile, TEST_SETTINGS, 1100);
      if (!result.ok) {
        throw new Error("expected-ok");
      }
      expect(Object.keys(result).sort()).toEqual(
        ["buySideTotal", "lines", "ok", "roundTripTotal", "sellSideTotal"].sort(),
      );
      for (const line of result.lines) {
        expect(Object.keys(line).sort()).toEqual(
          ["amount", "basis", "basisKind", "charge", "rateIds", "side"].sort(),
        );
        expect(typeof line.amount).toBe("number");
      }
    }
  });

  it("does not modify its arguments or the Rate_File", () => {
    const settings = { ...TEST_SETTINGS };
    const rateBefore = JSON.stringify(RATE_ENTRIES);
    const settingsBefore = JSON.stringify(settings);
    for (const profile of PROFILES) {
      run(profile, settings, 1100);
    }
    expect(JSON.stringify(settings)).toBe(settingsBefore);
    expect(JSON.stringify(RATE_ENTRIES)).toBe(rateBefore);
  });
});
