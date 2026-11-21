import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import { PROFILES, type Profile } from "../../apps/trade-checker/fees/types";
import {
  breakEvenWinRate,
  findBreakEven,
  handBreakEven,
  profitAfterCosts,
  type BreakEvenArgs,
} from "../../apps/trade-checker/src/break-even";
import { calculateCosts } from "../../apps/trade-checker/src/costs";
import { DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import { computePosition } from "../../apps/trade-checker/src/position";
import { centsToDollars as centsAsDollars } from "../../apps/trade-checker/src/rounding";
import { DEFAULT_SETTINGS, type Settings } from "../../apps/trade-checker/src/settings";
import type { CheckedTrade } from "../../apps/trade-checker/src/trade-types";
import { firstCents, limitCents, linearBreakEven } from "./helpers/linear-break-even";
import { makeRng } from "./helpers/rng";

const ZERO_SETTINGS: Settings = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 };
const NOT_FOUND_USD_COMMISSION = 15;

function fixtureTrade(): CheckedTrade {
  return {
    profile: "india-stock-delivery",
    account: 500000,
    buyPrice: 1000,
    stop: 950,
    target: 1100,
    settings: ZERO_SETTINGS,
    riskPercent: DEFAULT_RISK_PERCENT,
    thresholds: DEFAULT_THRESHOLDS,
    sharesOverride: null,
    winRate: null,
  };
}

function profitOf(args: BreakEvenArgs, price: number): number {
  const r = profitAfterCosts(args, price);
  if (!r.ok) throw new Error("expected ok");
  return r.value;
}

describe("findBreakEven, the Fixture", () => {
  // Working (India stock delivery, brokerage 0, DP charge 0, Shares 100, buy 1,000):
  //   Buy side total = 118.7406 (STT 100 + exchange 3.07 + SEBI 0.1 + GST 0.5706 + stamp duty 15).
  //   Sell side = 0.1037406 x P (sell rate 0.001037406 x 100 shares x P, flat part 0).
  //   Profit = 100 x (P - 1,000) - 118.7406 - 0.1037406 x P >= 0
  //   => P x (100 - 0.1037406) >= 100,000 + 118.7406
  //   => P >= 100,118.7406 / 99.8962594 = 1002.227122.
  //   On the one-hundredth grid the least price at or above that is 1002.23.
  const args: BreakEvenArgs = { profile: "india-stock-delivery", settings: ZERO_SETTINGS, shares: 100, buyPrice: 1000 };

  it("finds 1002.23", () => {
    const r = findBreakEven(args);
    if (r.status !== "found") throw new Error("expected found");
    expect(displayNumber(r.price, 2)).toBe("1002.23");
    expect(r.cents).toBe(100223n);
  });

  it("has a profit of zero or above at 1002.23 and below zero at 1002.22", () => {
    expect(profitOf(args, 1002.23) >= 0).toBe(true);
    expect(profitOf(args, 1002.22) < 0).toBe(true);
  });

  it("gives the same price by the hand formula", () => {
    const trade = fixtureTrade();
    const outcome = computePosition(trade, 100, "formula");
    if (!outcome.ok) throw new Error("expected ok");
    const found = findBreakEven(args);
    if (found.status !== "found") throw new Error("expected found");
    expect(handBreakEven(args, outcome.position)).toBe(found.price);
  });
});

describe("breakEvenWinRate", () => {
  it("is unreachable when the net target profit is zero or below", () => {
    expect(breakEvenWinRate(0, 10)).toEqual({ status: "unreachable" });
    expect(breakEvenWinRate(-1, 10)).toEqual({ status: "unreachable" });
  });

  it("divides the net stop loss by the sum", () => {
    // Working: 30 / (10 + 30) = 0.75.
    const r = breakEvenWinRate(10, 30);
    if (r.status !== "ok") throw new Error("expected ok");
    expect(displayNumber(r.value, 2)).toBe("0.75");
  });
});

describe("findBreakEven, the not-found cases", () => {
  // Working: buy 5, Shares 1, the limit is 2 x 5 = 10. At the limit the gross profit is 1 x (10 - 5) = 5.
  //   India: the DP charge (with the default setting) alone is above 5, so the profit at 10 is below zero.
  //   US: the commission is 15 on each side, 30 in all, above 5, so the profit at 10 is below zero.
  const cases: { name: string; args: BreakEvenArgs }[] = [
    {
      name: "india-stock-delivery",
      args: { profile: "india-stock-delivery", settings: DEFAULT_SETTINGS, shares: 1, buyPrice: 5 },
    },
    {
      name: "india-etf-delivery",
      args: { profile: "india-etf-delivery", settings: DEFAULT_SETTINGS, shares: 1, buyPrice: 5 },
    },
    {
      name: "us-stock-etf",
      args: {
        profile: "us-stock-etf",
        settings: { ...DEFAULT_SETTINGS, usCommission: NOT_FOUND_USD_COMMISSION },
        shares: 1,
        buyPrice: 5,
      },
    },
  ];

  for (const c of cases) {
    it(`gives not-found for ${c.name}, confirmed against calculateCosts`, () => {
      const costs = calculateCosts(c.args.profile, c.args.settings, 1, 5, 10);
      if (!costs.ok) throw new Error("expected ok");
      expect(5 - costs.roundTripTotal < 0).toBe(true);
      expect(findBreakEven(c.args)).toEqual({ status: "not-found" });
      expect(linearBreakEven(c.args)).toEqual({ status: "not-found" });
    });
  }
});

describe("Property 6", () => {
  it(
    "Feature: trade-checker-app, Property 6: The break-even price is the least passing grid price",
    { timeout: 120_000 },
    () => {
      const rng = makeRng(606);
      const buys = [5, 12.5, 50, 99.99, 500];
      let ran = 0;
      let found = 0;
      let notFound = 0;
      const perProfile: Record<string, number> = {};
      for (const p of PROFILES) perProfile[p] = 0;
      for (let i = 0; i < 2000; i += 1) {
        const settings: Settings = {
          indiaBrokerage: rng.int(0, 17),
          indiaDpCharge: rng.int(0, 17),
          usCommission: rng.int(0, 3),
        };
        const args: BreakEvenArgs = {
          profile: rng.pick<Profile>(PROFILES),
          settings,
          shares: rng.pick([1, 7, 100, 250]),
          buyPrice: rng.pick(buys),
        };
        const r = findBreakEven(args);
        if (r.status === "error") throw new Error("unexpected error");
        perProfile[args.profile] += 1;
        if (r.status === "found") {
          found += 1;
          expect(profitOf(args, r.price) >= 0).toBe(true);
          expect(r.cents > firstCents(args.buyPrice) - 1n).toBe(true);
          expect(r.cents <= limitCents(args.buyPrice)).toBe(true);
          if (r.cents > firstCents(args.buyPrice)) {
            const below = profitAfterCosts(args, centsBelow(r.cents));
            if (!below.ok) throw new Error("expected ok");
            expect(below.value < 0).toBe(true);
          }
        } else {
          notFound += 1;
          const atLimit = profitOf(args, centsAsDollars(limitCents(args.buyPrice)));
          expect(atLimit < 0).toBe(true);
        }
        ran += 1;
      }
      expect(ran).toBeGreaterThan(0);
      for (const p of PROFILES) expect(perProfile[p]).toBeGreaterThan(0);
      expect(found).toBeGreaterThan(0);
      expect(notFound).toBeGreaterThan(0);
    },
  );
});

function centsBelow(cents: bigint): number {
  return centsAsDollars(cents - 1n);
}

describe("Property 7", () => {
  it(
    "Feature: trade-checker-app, Property 7: The search equals a linear scan, and profit rises with price",
    { timeout: 120_000 },
    () => {
      let ran = 0;
      let found = 0;
      let notFound = 0;
      for (const profile of PROFILES) {
        for (const buyPrice of [5, 50, 500]) {
          for (const shares of [1, 7, 100]) {
            const args: BreakEvenArgs = { profile, settings: DEFAULT_SETTINGS, shares, buyPrice };
            const result = findBreakEven(args);
            expect(result).toEqual(linearBreakEven(args));
            if (result.status === "found") found += 1;
            if (result.status === "not-found") notFound += 1;

            // Profit rises over the first 5,000 grid prices, or up to the limit.
            const start = firstCents(buyPrice);
            const limit = limitCents(buyPrice);
            let previous = profitOf(args, centsAsDollars(start));
            for (let step = 1n; step < 5000n && start + step <= limit; step += 1n) {
              const next = profitOf(args, centsAsDollars(start + step));
              expect(next - previous >= -1e-9).toBe(true);
              previous = next;
            }
            ran += 1;
          }
        }
      }
      expect(ran).toBeGreaterThan(0);
      expect(found).toBeGreaterThan(0);
      expect(notFound).toBeGreaterThan(0);
    },
  );
});
