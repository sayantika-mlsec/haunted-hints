import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import { DEFAULT_SETTINGS } from "../../apps/trade-checker/src/settings";
import { DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import { MAX_EXACT_WHOLE } from "../../apps/trade-checker/src/rounding";
import { computeShares, zeroSharesView } from "../../apps/trade-checker/src/shares";
import type { CheckedTrade } from "../../apps/trade-checker/src/trade-types";
import { makeRng } from "./helpers/rng";

interface Args {
  account: number;
  buyPrice: number;
  stop: number;
  riskPercent: number;
  sharesOverride?: number | null;
}

function trade(a: Args): CheckedTrade {
  return {
    profile: "india-stock-delivery",
    account: a.account,
    buyPrice: a.buyPrice,
    stop: a.stop,
    target: a.buyPrice + a.buyPrice,
    settings: DEFAULT_SETTINGS,
    riskPercent: a.riskPercent,
    thresholds: DEFAULT_THRESHOLDS,
    sharesOverride: a.sharesOverride ?? null,
    winRate: null,
  };
}

function okValue(t: CheckedTrade) {
  const r = computeShares(t);
  if (!r.ok) throw new Error("expected ok");
  return r;
}

describe("computeShares", () => {
  it("takes the affordable limit when it is smaller", () => {
    // Working: account 1000, risk 50%, buy 100, stop 90.
    // Risk amount = 1000 x 50 / 100 = 500. Loss per share = 100 - 90 = 10.
    // riskShares = floor(500 / 10) = 50. affordableShares = floor(1000 / 100) = 10.
    // The smaller one wins: 10.
    const r = okValue(trade({ account: 1000, buyPrice: 100, stop: 90, riskPercent: 50 }));
    expect(displayNumber(r.riskShares as number, 0)).toBe("50");
    expect(displayNumber(r.affordableShares as number, 0)).toBe("10");
    expect(displayNumber(r.shares, 0)).toBe("10");
    expect(r.source).toBe("formula");
  });

  it("gives the Fixture shares", () => {
    // Working: account 500000, risk 1%, buy 1000, stop 950.
    // Risk amount = 500000 x 1 / 100 = 5000. Loss per share = 1000 - 950 = 50.
    // riskShares = 5000 / 50 = 100. affordableShares = 500000 / 1000 = 500. Shares = 100.
    const r = okValue(trade({ account: 500000, buyPrice: 1000, stop: 950, riskPercent: 1 }));
    expect(displayNumber(r.riskShares as number, 0)).toBe("100");
    expect(displayNumber(r.affordableShares as number, 0)).toBe("500");
    expect(displayNumber(r.shares, 0)).toBe("100");
  });

  it("uses an override as given", () => {
    // Working: the Fixture formula gives 100; the override 7 wins and is not checked here.
    const r = okValue(trade({ account: 500000, buyPrice: 1000, stop: 950, riskPercent: 1, sharesOverride: 7 }));
    expect(displayNumber(r.shares, 0)).toBe("7");
    expect(r.source).toBe("override");
    expect(displayNumber(r.riskShares as number, 0)).toBe("100");
  });

  it("gives value-too-large above 9007199254740991, path $.account", () => {
    // Working: account 2^53 = 9007199254740992, buy 1, stop 0.5, risk 100%.
    // affordableShares = 9007199254740992 / 1, which is one above the limit.
    // riskShares = account x 100 / (100 x 0.5) = twice that. The smaller is still too large.
    const r = computeShares(trade({ account: 9007199254740992, buyPrice: 1, stop: 0.5, riskPercent: 100 }));
    expect(r).toEqual({ ok: false, errors: [{ code: "value-too-large", path: "$.account" }] });
  });

  it("accepts exactly 9007199254740991", () => {
    // Working: account 9007199254740991, buy 1: affordable = 9007199254740991, the limit itself.
    const r = okValue(trade({ account: 9007199254740991, buyPrice: 1, stop: 0.5, riskPercent: 100 }));
    // The risk limit is account x 100 / (100 x 0.5) = 18014398509481982, twice the exact limit,
    // so riskShares is null. The affordable limit is 9007199254740991, so shares is that.
    expect(r.riskShares).toBeNull();
    expect(r.affordableShares).toBe(9007199254740991);
    expect(r.shares).toBe(9007199254740991);
  });

  it("accepts an override of exactly MAX_EXACT_WHOLE", () => {
    // Working: the override 2^53 - 1 = 9007199254740991 is the largest exact whole number.
    const limit = Number(MAX_EXACT_WHOLE);
    const r = okValue(trade({ account: 1000, buyPrice: 100, stop: 90, riskPercent: 50, sharesOverride: limit }));
    expect(r.shares).toBe(limit);
    expect(r.source).toBe("override");
  });

  it("gives value-too-large, path $.sharesOverride, for an override above MAX_EXACT_WHOLE", () => {
    // Working: the override 2^53 = 9007199254740992 is one above the limit.
    const r = computeShares(
      trade({ account: 1000, buyPrice: 100, stop: 90, riskPercent: 50, sharesOverride: Number(MAX_EXACT_WHOLE + 1n) }),
    );
    expect(r).toEqual({ ok: false, errors: [{ code: "value-too-large", path: "$.sharesOverride" }] });
  });

  it("handles a fractional risk percent", () => {
    // Working: account 10000, risk 0.5%, buy 100, stop 98.
    // Risk amount = 10000 x 0.5 / 100 = 50. Loss per share = 100 - 98 = 2.
    // riskShares = floor(50 / 2) = 25. affordableShares = floor(10000 / 100) = 100.
    // The smaller one wins: 25.
    const r = okValue(trade({ account: 10000, buyPrice: 100, stop: 98, riskPercent: 0.5 }));
    expect(r.riskShares).toBe(25);
    expect(r.affordableShares).toBe(100);
    expect(r.shares).toBe(25);
  });
});

describe("zeroSharesView", () => {
  it("names the risk cause", () => {
    // Working: account 1000, risk 1%, buy 100, stop 50.
    // Risk amount = 1000 x 1 / 100 = 10. Loss per share = 50. floor(10 / 50) = 0.
    // affordableShares = floor(1000 / 100) = 10, so only the risk limit is zero.
    const t = trade({ account: 1000, buyPrice: 100, stop: 50, riskPercent: 1 });
    expect(okValue(t).shares).toBe(0);
    const v = zeroSharesView(t);
    expect(v.causes).toEqual(["risk"]);
    expect(displayNumber(v.riskAmount, 0)).toBe("10");
    expect(displayNumber(v.lossPerShare, 0)).toBe("50");
  });

  it("names the afford cause", () => {
    // Working: account 50, risk 100%, buy 100, stop 99.
    // Risk amount = 50. Loss per share = 1. riskShares = 50. affordableShares = floor(50 / 100) = 0.
    const t = trade({ account: 50, buyPrice: 100, stop: 99, riskPercent: 100 });
    expect(okValue(t).shares).toBe(0);
    expect(zeroSharesView(t).causes).toEqual(["afford"]);
  });

  it("names both causes", () => {
    // Working: account 50, risk 1%, buy 100, stop 50.
    // Risk amount = 0.5, loss per share = 50, riskShares = 0. affordableShares = 0.
    const t = trade({ account: 50, buyPrice: 100, stop: 50, riskPercent: 1 });
    expect(okValue(t).shares).toBe(0);
    // Displayed to 2 places: riskAmount 0.5 gives "0.50", lossPerShare 50 gives "50.00".
    const v = zeroSharesView(t);
    expect(v.causes).toEqual(["risk", "afford"]);
    expect(displayNumber(v.riskAmount, 2)).toBe("0.50");
    expect(displayNumber(v.lossPerShare, 2)).toBe("50.00");
  });
});

describe("Property 3", () => {
  it(
    "Feature: trade-checker-app, Property 3: Shares respect both limits and are the greatest that do",
    { timeout: 120_000 },
    () => {
      const rng = makeRng(303);
      let ran = 0;
      for (let i = 0; i < 2000; i += 1) {
        // Integer cents, so the BigInt reference needs no decimals.
        const buyC = rng.int(100, 2000000);
        const stopC = rng.int(1, buyC - 1);
        const accountC = rng.int(100, 2000000000);
        const percent = rng.int(1, 100);
        const t = trade({ account: accountC / 100, buyPrice: buyC / 100, stop: stopC / 100, riskPercent: percent });

        const A = BigInt(accountC);
        const B = BigInt(buyC);
        const loss = B - BigInt(stopC);
        const P = BigInt(percent);
        const refRisk = (A * P) / (100n * loss);
        const refAfford = A / B;
        const refShares = refRisk < refAfford ? refRisk : refAfford;

        const r = okValue(t);
        expect(BigInt(r.riskShares as number)).toBe(refRisk);
        expect(BigInt(r.affordableShares as number)).toBe(refAfford);
        expect(BigInt(r.shares)).toBe(refShares);

        // Both limits respected.
        const s = BigInt(r.shares);
        expect(s * 100n * loss <= A * P).toBe(true);
        expect(s * B <= A).toBe(true);
        // One more share breaks at least one limit.
        const more = s + 1n;
        expect(more * 100n * loss > A * P || more * B > A).toBe(true);
        ran += 1;
      }
      expect(ran).toBeGreaterThan(0);
    },
  );
});
