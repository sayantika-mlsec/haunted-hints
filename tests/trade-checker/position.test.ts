import { describe, expect, it, vi } from "vitest";
import { displayNumber } from "skeleton";
import { DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import { computePosition, type PositionResult } from "../../apps/trade-checker/src/position";
import { DEFAULT_SETTINGS, type Settings } from "../../apps/trade-checker/src/settings";
import { computeShares } from "../../apps/trade-checker/src/shares";
import type { CheckedTrade } from "../../apps/trade-checker/src/trade-types";
import type { Profile } from "../../apps/trade-checker/fees/types";
import { makeRng } from "./helpers/rng";
import { ALL_VALID_POSITIONS } from "./helpers/trade-grid";

const recorded = vi.hoisted(() => ({
  list: [] as { args: unknown[]; result: unknown }[],
}));

vi.mock("../../apps/trade-checker/src/costs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../apps/trade-checker/src/costs")>();
  return {
    ...actual,
    calculateCosts: (...args: Parameters<typeof actual.calculateCosts>) => {
      const result = actual.calculateCosts(...args);
      recorded.list.push({ args, result });
      return result;
    },
  };
});

function money(x: number): string {
  return displayNumber(x, 2);
}

function abs(x: number): number {
  return x < 0 ? -x : x;
}

const ZERO_SETTINGS: Settings = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 };

function trade(args: {
  profile: Profile;
  account: number;
  buyPrice: number;
  stop: number;
  target: number;
  settings: Settings;
  riskPercent?: number;
}): CheckedTrade {
  return {
    profile: args.profile,
    account: args.account,
    buyPrice: args.buyPrice,
    stop: args.stop,
    target: args.target,
    settings: args.settings,
    riskPercent: args.riskPercent ?? DEFAULT_RISK_PERCENT,
    thresholds: DEFAULT_THRESHOLDS,
    sharesOverride: null,
    winRate: null,
  };
}

function positionOf(t: CheckedTrade, shares: number): PositionResult {
  const r = computePosition(t, shares, "override");
  if (!r.ok) throw new Error("expected ok");
  return r.position;
}

const FIXTURE = trade({
  profile: "india-stock-delivery",
  account: 500000,
  buyPrice: 1000,
  stop: 950,
  target: 1100,
  settings: ZERO_SETTINGS,
});

function fixturePosition(): PositionResult {
  const s = computeShares(FIXTURE);
  if (!s.ok) throw new Error("expected ok");
  const r = computePosition(FIXTURE, s.shares, s.source);
  if (!r.ok) throw new Error("expected ok");
  return r.position;
}

describe("computePosition, the Fixture", () => {
  // Working (India stock delivery, brokerage 0, DP charge 0, account 500,000, risk 1%,
  // buy 1,000, stop 950, target 1,100):
  //   Shares: risk amount 500,000 x 1% = 5,000; loss per share 1,000 - 950 = 50; 5,000 / 50 = 100.
  //   Affordable 500,000 / 1,000 = 500. The smaller is 100.
  //   Price risk (1R) = 100 x 50 = 5,000.
  //   Gross target profit = 100 x (1,100 - 1,000) = 10,000.
  //   Cost at the target: STT 100,000 x 0.1% + 110,000 x 0.1% = 100 + 110 = 210;
  //     exchange (100,000 + 110,000) x 0.00307% = 6.447; SEBI 210,000 x 0.0001% = 0.21;
  //     GST 18% x (6.447 + 0.21) = 1.19826; stamp duty 100,000 x 0.015% = 15;
  //     total 232.85526.
  //   Net target profit = 10,000 - 232.85526 = 9,767.14474.
  //   R-multiple = 9,767.14474 / 5,000 = 1.953428948.
  //   Cost at the stop: STT 100 + 95 = 195; exchange (100,000 + 95,000) x 0.00307% = 5.9865;
  //     SEBI 0.195; GST 18% x (5.9865 + 0.195) = 1.11267; stamp duty 15; total 217.29417.
  //   Net stop loss = 5,000 + 217.29417 = 5,217.29417.
  //   Sell side at the target: 110 + 3.377 + 0.11 + 18% x 3.487 = 114.11466.
  //   Sell side at the stop: 95 + 2.9165 + 0.095 + 18% x 3.0115 = 98.55357.
  //   sellRate = (114.11466 - 98.55357) / (100 x (1,100 - 950)) = 15.56109 / 15,000 = 0.001037406.
  //   sellFlat = 98.55357 - 0.001037406 x 100 x 950 = 98.55357 - 98.55357 = 0.
  it("gives the hand-worked amounts", () => {
    const p = fixturePosition();
    expect(displayNumber(p.shares, 0)).toBe("100");
    expect(p.sharesSource).toBe("formula");
    expect(money(p.positionValue)).toBe("100000.00");
    expect(money(p.priceRisk)).toBe("5000.00");
    expect(money(p.grossTargetProfit)).toBe("10000.00");
    expect(money(p.atTarget.roundTripTotal)).toBe("232.86");
    expect(money(p.netTargetProfit)).toBe("9767.14");
    expect(displayNumber(p.rMultiple, 2)).toBe("1.95");
    expect(money(p.atStop.roundTripTotal)).toBe("217.29");
    expect(money(p.netStopLoss)).toBe("5217.29");
  });

  it("gives sellRate and sellFlat of the straight line", () => {
    const p = fixturePosition();
    expect(displayNumber(p.sellRate, 9)).toBe("0.001037406");
    expect(abs(p.sellFlat) < 1e-9).toBe(true);
  });

  it("holds the lines and totals of each exit", () => {
    const p = fixturePosition();
    // The buy side is the same at both exits (buy value 100,000):
    // STT 100 + exchange 3.07 + SEBI 0.1 + GST 18% x (3.07 + 0.1) = 0.5706 + stamp duty 15 = 118.7406.
    expect(displayNumber(p.atTarget.buySideTotal, 4)).toBe("118.7406");
    expect(displayNumber(p.atStop.buySideTotal, 4)).toBe("118.7406");
    expect(p.atTarget.lines.length).toBeGreaterThan(0);
    expect(p.atTarget.roundTripTotal).toBe(p.atTarget.buySideTotal + p.atTarget.sellSideTotal);
  });
});

describe("computePosition, a US example", () => {
  // Working (US stock/ETF, commission 0): 100 shares, buy 50, stop 45, target 60.
  //   Price risk = 100 x (50 - 45) = 500. Gross target profit = 100 x (60 - 50) = 1,000.
  //   Sell at 60: value 6,000. SEC fee = 6,000 x SEC rate / 1,000,000 = 6,000 x 20.6 / 1,000,000
  //     = 0.1236, up to the next cent 0.13. FINRA TAF = 100 x 0.000195 = 0.0195, up to 0.02.
  //     Sell side 0.15. Buy side 0 (commission 0). Round trip 0.15.
  //   Sell at 45: value 4,500. SEC fee = 4,500 x 20.6 / 1,000,000 = 0.0927, up to 0.10.
  //     FINRA TAF 0.0195, up to 0.02. Sell side 0.12. Round trip 0.12.
  //   Net target profit = 1,000 - 0.15 = 999.85. Net stop loss = 500 + 0.12 = 500.12.
  //   R-multiple = 999.85 / 500 = 1.9997.
  it("adds the SEC fee and the FINRA TAF on the sell side", () => {
    const t = trade({
      profile: "us-stock-etf",
      account: 100000,
      buyPrice: 50,
      stop: 45,
      target: 60,
      settings: DEFAULT_SETTINGS,
    });
    const p = positionOf(t, 100);
    expect(money(p.priceRisk)).toBe("500.00");
    expect(money(p.grossTargetProfit)).toBe("1000.00");
    expect(money(p.atTarget.sellSideTotal)).toBe("0.15");
    expect(money(p.atTarget.roundTripTotal)).toBe("0.15");
    expect(money(p.atStop.roundTripTotal)).toBe("0.12");
    expect(money(p.netTargetProfit)).toBe("999.85");
    expect(money(p.netStopLoss)).toBe("500.12");
    expect(displayNumber(p.rMultiple, 4)).toBe("1.9997");
    expect(p.atTarget.lines.map((l) => l.charge)).toEqual(["commission", "commission", "sec-fee", "finra-taf"]);
  });
});

describe("computePosition, an India ETF example", () => {
  // Working (India ETF delivery, brokerage 0, DP charge 0): 1,000 shares, buy 100, stop 90, target 120.
  //   Buy value 100,000. Buy side: STT 0; exchange 100,000 x 0.00307% = 3.07; SEBI 100,000 x 0.0001% = 0.1;
  //     GST 18% x (3.07 + 0.1) = 0.5706; stamp duty 100,000 x 0.015% = 15. Total 18.7406.
  //   Sell at 120: value 120,000. STT 120,000 x 0.001% = 1.2; exchange 3.684; SEBI 0.12;
  //     GST 18% x (3.684 + 0.12) = 0.68472. Sell side 5.68872. Round trip 24.42932.
  //   Sell at 90: value 90,000. STT 0.9; exchange 2.763; SEBI 0.09; GST 18% x (2.763 + 0.09) = 0.51354.
  //     Sell side 4.26654. Round trip 23.00714.
  //   Price risk = 1,000 x (100 - 90) = 10,000. Gross target profit = 1,000 x 20 = 20,000.
  //   Net target profit = 20,000 - 24.42932 = 19,975.57068. Net stop loss = 10,000 + 23.00714 = 10,023.00714.
  //   R-multiple = 19,975.57068 / 10,000 = 1.997557068.
  it("uses the ETF STT and the buy-side stamp duty", () => {
    const t = trade({
      profile: "india-etf-delivery",
      account: 1000000,
      buyPrice: 100,
      stop: 90,
      target: 120,
      settings: ZERO_SETTINGS,
    });
    const p = positionOf(t, 1000);
    expect(displayNumber(p.atTarget.buySideTotal, 4)).toBe("18.7406");
    expect(displayNumber(p.atTarget.sellSideTotal, 5)).toBe("5.68872");
    expect(displayNumber(p.atStop.sellSideTotal, 5)).toBe("4.26654");
    expect(money(p.atTarget.roundTripTotal)).toBe("24.43");
    expect(money(p.atStop.roundTripTotal)).toBe("23.01");
    expect(money(p.priceRisk)).toBe("10000.00");
    expect(money(p.netTargetProfit)).toBe("19975.57");
    expect(money(p.netStopLoss)).toBe("10023.01");
    expect(displayNumber(p.rMultiple, 6)).toBe("1.997557");
  });
});

describe("computePosition, an overflowing product", () => {
  it("gives value-not-finite with the path of the exit", () => {
    // Working: shares 2, buy = MAX / 4, stop = MAX / 8, target = 0.9 x MAX.
    // 2 x buy = MAX / 2 is finite, 2 x target = 1.8 x MAX overflows, so the target exit fails.
    const big = Number.MAX_VALUE;
    const t = trade({
      profile: "india-stock-delivery",
      account: big,
      buyPrice: big / 4,
      stop: big / 8,
      target: big * 0.9,
      settings: ZERO_SETTINGS,
    });
    const r = computePosition(t, 2, "override");
    expect(r).toEqual({ ok: false, errors: [{ code: "value-not-finite", path: "$.target" }] });
  });
});

describe("computePosition, the Starting_Example", () => {
  // Working (India stock delivery, default settings: brokerage 0, DP charge 15.34;
  // account 2,000, buy 100, stop 96, target 104, shares 12 by override):
  //   Price risk (1R) = 12 x (100 - 96) = 48. Gross target profit = 12 x (104 - 100) = 48.
  //   Buy side (buy value 1,200): STT 1,200 x 0.1% = 1.2; exchange 1,200 x 0.00307% = 0.03684;
  //     SEBI 1,200 x 0.0001% = 0.0012; GST 18% x (0.03684 + 0.0012) = 0.0068472;
  //     stamp duty 1,200 x 0.015% = 0.18. Total 1.4248872.
  //   Sell at 104 (value 1,248): STT 1.248; exchange 1,248 x 0.00307% = 0.0383136; SEBI 0.001248;
  //     GST 18% x (0.0383136 + 0.001248) = 0.007121088; DP charge 15.34.
  //     Sell side 16.634682688. Round trip 1.4248872 + 16.634682688 = 18.059569888, shown 18.06.
  //   Sell at 96 (value 1,152): STT 1.152; exchange 0.0353664; SEBI 0.001152;
  //     GST 18% x (0.0353664 + 0.001152) = 0.006573312; DP charge 15.34.
  //     Sell side 16.535091712. Round trip 1.4248872 + 16.535091712 = 17.959978912, shown 17.96.
  //   Net target profit = 48 - 18.059569888 = 29.940430112, shown 29.94.
  //   Net stop loss = 48 + 17.959978912 = 65.959978912, shown 65.96.
  //   R-multiple = 29.940430112 / 48 = 0.62375896, shown 0.62.
  //   sellRate = (16.634682688 - 16.535091712) / (12 x (104 - 96)) = 0.099590976 / 96 = 0.001037406.
  //   sellFlat = 16.535091712 - 0.001037406 x 12 x 96 = 16.535091712 - 1.195091712 = 15.34 (the DP charge).
  it("gives the hand-worked amounts", () => {
    const t = trade({
      profile: "india-stock-delivery",
      account: 2000,
      buyPrice: 100,
      stop: 96,
      target: 104,
      settings: DEFAULT_SETTINGS,
    });
    const p = positionOf(t, 12);
    expect(money(p.priceRisk)).toBe("48.00");
    expect(money(p.atTarget.roundTripTotal)).toBe("18.06");
    expect(money(p.atStop.roundTripTotal)).toBe("17.96");
    expect(money(p.netTargetProfit)).toBe("29.94");
    expect(money(p.netStopLoss)).toBe("65.96");
    expect(displayNumber(p.rMultiple, 2)).toBe("0.62");
    expect(displayNumber(p.sellRate, 9)).toBe("0.001037406");
    expect(money(p.sellFlat)).toBe("15.34");
  });
});

describe("computePosition, a derived value that is not finite", () => {
  it("gives $.stop when the R-multiple overflows", () => {
    // Working: shares 1, buy 1, stop 1 - 2^-53, target 1e300, zero settings.
    // Price risk = 1 x 2^-53 = about 1.1e-16, above zero. Net target profit is about 1e300 (minus 0.1% x 1e300 costs).
    // R-multiple = about 1e300 / 1.1e-16 = about 9e315, above the largest number, so it is infinite.
    // Both exits pass calculateCosts (1 x 1e300 is finite). The net stop loss is finite.
    const t = trade({
      profile: "india-stock-delivery",
      account: 1,
      buyPrice: 1,
      stop: 1 - 2 ** -53,
      target: 1e300,
      settings: ZERO_SETTINGS,
    });
    expect(computePosition(t, 1, "override")).toEqual({
      ok: false,
      errors: [{ code: "value-not-finite", path: "$.stop" }],
    });
  });

  it("gives $.target and $.stop when a cost total overflows", () => {
    // Working: brokerage = the largest number, shares 1, buy 100, stop 96, target 104.
    // Each calculateCosts call passes (the settings and the products are finite).
    // Each round trip = brokerage on the buy side + brokerage on the sell side = 2 x largest = infinite.
    // Net target profit = 4 - infinity = -infinity (path $.target).
    // Net stop loss = 4 + infinity = infinity, and the R-multiple = -infinity / 4 (path $.stop).
    // The sell side totals stay finite (the largest number plus small charges rounds back to it),
    // so sellRate is 0 and sellFlat is finite.
    const t = trade({
      profile: "india-stock-delivery",
      account: 1000,
      buyPrice: 100,
      stop: 96,
      target: 104,
      settings: { ...ZERO_SETTINGS, indiaBrokerage: Number.MAX_VALUE },
    });
    expect(computePosition(t, 1, "override")).toEqual({
      ok: false,
      errors: [
        { code: "value-not-finite", path: "$.target" },
        { code: "value-not-finite", path: "$.stop" },
      ],
    });
  });
});

describe("computePosition, no formula of its own", () => {
  it("returns exactly what calculateCosts returned for the target and the stop", () => {
    recorded.list.length = 0;
    const p = positionOf(FIXTURE, 100);
    expect(recorded.list).toHaveLength(2);

    const forTarget = recorded.list.find((c) => c.args[4] === FIXTURE.target);
    const forStop = recorded.list.find((c) => c.args[4] === FIXTURE.stop);
    if (forTarget === undefined || forStop === undefined) throw new Error("call-missing");

    for (const call of recorded.list) {
      expect(call.args.slice(0, 4)).toEqual([FIXTURE.profile, FIXTURE.settings, 100, FIXTURE.buyPrice]);
    }
    // The recorded return also holds ok: true; CostSide holds the four cost fields.
    expect(forTarget.result).toEqual({ ok: true, ...p.atTarget });
    expect(forStop.result).toEqual({ ok: true, ...p.atStop });
  });
});

describe("Property 4", () => {
  it(
    "Feature: trade-checker-app, Property 4: Position outputs are finite and satisfy their identities",
    { timeout: 120_000 },
    () => {
      const rng = makeRng(404);
      let ran = 0;
      for (let i = 0; i < 2000; i += 1) {
        const g = rng.pick(ALL_VALID_POSITIONS);
        const settings: Settings = {
          indiaBrokerage: rng.int(0, 17),
          indiaDpCharge: rng.int(0, 17),
          usCommission: rng.int(0, 17),
        };
        const t = trade({ ...g, settings });
        const shares = rng.int(1, 3000);
        const p = positionOf(t, shares);

        const nums = [
          p.priceRisk,
          p.atTarget.roundTripTotal,
          p.atStop.roundTripTotal,
          p.netStopLoss,
          p.netTargetProfit,
          p.rMultiple,
          p.sellRate,
          p.sellFlat,
        ];
        for (const n of nums) expect(n - n).toBe(0);
        expect(p.priceRisk).toBeGreaterThanOrEqual(0);
        expect(p.atTarget.roundTripTotal).toBeGreaterThanOrEqual(0);
        expect(p.atStop.roundTripTotal).toBeGreaterThanOrEqual(0);
        expect(p.netStopLoss).toBeGreaterThanOrEqual(0);

        expect(p.priceRisk).toBe(shares * (t.buyPrice - t.stop));
        expect(p.netTargetProfit).toBe(p.grossTargetProfit - p.atTarget.roundTripTotal);
        expect(p.netStopLoss).toBe(p.priceRisk + p.atStop.roundTripTotal);
        expect(abs(p.rMultiple * p.priceRisk - p.netTargetProfit)).toBeLessThanOrEqual(
          1e-9 * (abs(p.netTargetProfit) + p.priceRisk),
        );

        if (t.profile !== "us-stock-etf") {
          const atT = p.sellRate * shares * t.target + p.sellFlat;
          const atS = p.sellRate * shares * t.stop + p.sellFlat;
          expect(abs(atT - p.atTarget.sellSideTotal)).toBeLessThanOrEqual(1e-9 * p.atTarget.sellSideTotal);
          expect(abs(atS - p.atStop.sellSideTotal)).toBeLessThanOrEqual(1e-9 * p.atStop.sellSideTotal);
        }
        ran += 1;
      }
      expect(ran).toBeGreaterThan(0);
    },
  );
});

describe("Property 5", () => {
  it(
    "Feature: trade-checker-app, Property 5: Exits are independent",
    { timeout: 120_000 },
    () => {
      const rng = makeRng(505);
      let ran = 0;
      for (let i = 0; i < 2000; i += 1) {
        const g = rng.pick(ALL_VALID_POSITIONS);
        const t = trade({ ...g, settings: DEFAULT_SETTINGS });
        const shares = rng.int(1, 3000);
        const base = positionOf(t, shares);

        // Only the target changes.
        const target2 = t.buyPrice + rng.int(1, 100);
        const moved = positionOf({ ...t, target: target2 }, shares);
        expect(moved.shares).toBe(base.shares);
        expect(moved.priceRisk).toBe(base.priceRisk);
        expect(moved.atStop).toEqual(base.atStop);
        expect(moved.netStopLoss).toBe(base.netStopLoss);

        // Only the stop changes.
        const stop2 = rng.int(1, t.buyPrice - 1);
        const lowered = positionOf({ ...t, stop: stop2 }, shares);
        expect(lowered.grossTargetProfit).toBe(base.grossTargetProfit);
        expect(lowered.atTarget).toEqual(base.atTarget);
        ran += 1;
      }
      expect(ran).toBeGreaterThan(0);
    },
  );
});
