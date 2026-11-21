import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import { DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import { computePosition, type PositionResult } from "../../apps/trade-checker/src/position";
import { DEFAULT_SETTINGS, type Settings } from "../../apps/trade-checker/src/settings";
import { WARNING_IDS, type CheckedTrade, type Thresholds, type WarningId } from "../../apps/trade-checker/src/trade-types";
import { evaluateWarnings, type WarningResult } from "../../apps/trade-checker/src/warnings";
import { makeRng } from "./helpers/rng";
import { ALL_VALID_POSITIONS } from "./helpers/trade-grid";

const ZERO_SETTINGS: Settings = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 };

function trade(args: {
  account: number;
  buyPrice: number;
  stop: number;
  target: number;
  thresholds?: Partial<Thresholds>;
  settings?: Settings;
  profile?: CheckedTrade["profile"];
}): CheckedTrade {
  return {
    profile: args.profile ?? "india-stock-delivery",
    account: args.account,
    buyPrice: args.buyPrice,
    stop: args.stop,
    target: args.target,
    settings: args.settings ?? ZERO_SETTINGS,
    riskPercent: DEFAULT_RISK_PERCENT,
    thresholds: { ...DEFAULT_THRESHOLDS, ...args.thresholds },
    sharesOverride: null,
    winRate: null,
  };
}

function positionOf(t: CheckedTrade, shares: number): PositionResult {
  const r = computePosition(t, shares, "override");
  if (!r.ok) throw new Error("expected ok");
  return r.position;
}

function warn(t: CheckedTrade, shares: number): readonly WarningResult[] {
  return evaluateWarnings(t, positionOf(t, shares));
}

function byId(list: readonly WarningResult[], id: WarningId): WarningResult {
  const found = list.find((w) => w.id === id);
  if (!found) throw new Error("missing warning");
  return found;
}

const FIXTURE = trade({ account: 500000, buyPrice: 1000, stop: 950, target: 1100 });
const FIXTURE_SHARES = 100;

describe("evaluateWarnings, the Fixture", () => {
  // Working (India stock delivery, brokerage 0, DP charge 0, account 500,000, risk 1%,
  // buy 1,000, stop 950, target 1,100, Shares 100):
  //   Warning 1: price risk 100 x 50 = 5,000; 5,000 / 500,000 x 100 = 1%; threshold 2%; no.
  //   Warning 2: cost at target 232.85526; gross target profit 100 x 100 = 10,000;
  //     232.85526 / 10,000 x 100 = 2.3285526%; threshold 20%; no.
  //   Warning 3: R-multiple 9,767.14474 / 5,000 = 1.953428948; threshold 2; 1.95 < 2; yes.
  //   Warning 4: position value 100 x 1,000 = 100,000; 100,000 / 500,000 x 100 = 20%; threshold 50%; no.
  //   Warning 5: cost at stop 217.29417; 217.29417 / 5,000 x 100 = 4.345883%; threshold 25%; no.
  it("fires only Warning 3 and carries the observed numbers", () => {
    const list = warn(FIXTURE, FIXTURE_SHARES);
    expect(list.map((w) => w.id)).toEqual([...WARNING_IDS]);
    expect(list.map((w) => w.fired)).toEqual([false, false, true, false, false]);
    expect(displayNumber(byId(list, "risk-of-account").observed, 2)).toBe("1.00");
    expect(displayNumber(byId(list, "cost-of-target-profit").observed, 2)).toBe("2.33");
    expect(displayNumber(byId(list, "reward-multiple").observed, 2)).toBe("1.95");
    expect(displayNumber(byId(list, "size-of-account").observed, 2)).toBe("20.00");
    expect(displayNumber(byId(list, "cost-of-risk").observed, 2)).toBe("4.35");
  });

  it("carries each threshold from the trade", () => {
    const list = warn(FIXTURE, FIXTURE_SHARES);
    for (const id of WARNING_IDS) {
      expect(byId(list, id).threshold).toBe(DEFAULT_THRESHOLDS[id]);
    }
  });
});

describe("evaluateWarnings, Warnings 1 and 4 around the threshold", () => {
  // Fixture: Warning 1 observed is exactly 1 (5,000 / 500,000 x 100) and Warning 4 observed is exactly 20.
  const cases: ReadonlyArray<readonly [WarningId, number, number, number]> = [
    ["risk-of-account", 0.99, 1, 1.01],
    ["size-of-account", 19.99, 20, 20.01],
  ];
  for (const [id, below, at, above] of cases) {
    it(`${id} fires when the observed value is above the threshold`, () => {
      expect(byId(warn(trade({ account: 500000, buyPrice: 1000, stop: 950, target: 1100, thresholds: { [id]: below } }), FIXTURE_SHARES), id).fired).toBe(true);
    });
    it(`${id} does not fire when the observed value equals the threshold`, () => {
      expect(byId(warn(trade({ account: 500000, buyPrice: 1000, stop: 950, target: 1100, thresholds: { [id]: at } }), FIXTURE_SHARES), id).fired).toBe(false);
    });
    it(`${id} does not fire when the observed value is below the threshold`, () => {
      expect(byId(warn(trade({ account: 500000, buyPrice: 1000, stop: 950, target: 1100, thresholds: { [id]: above } }), FIXTURE_SHARES), id).fired).toBe(false);
    });
  }
});

describe("evaluateWarnings, the 2%-of-account decimal case", () => {
  // Warning 1: Shares 3, buy 2.24, stop 1.14, account 165, threshold 2.
  //   Exact: 3 x (2.24 - 1.14) = 3 x 1.10 = 3.30; 3.30 / 165 = 2%. Equal, so it does not fire.
  //   In doubles the price risk is 3.3000000000000007, so the double ratio is 2.0000000000000004,
  //   which is above 2. The exact comparison must still say no.
  it("Warning 1 does not fire at exactly 2% when the doubles round up", () => {
    const t = trade({ account: 165, buyPrice: 2.24, stop: 1.14, target: 2.5, thresholds: { "risk-of-account": 2 } });
    const list = warn(t, 3);
    const w = byId(list, "risk-of-account");
    expect(w.observed > w.threshold).toBe(true);
    expect(w.fired).toBe(false);
  });

  it("Warning 1 fires when the threshold is just under 2%", () => {
    const t = trade({ account: 165, buyPrice: 2.24, stop: 1.14, target: 2.5, thresholds: { "risk-of-account": 1.99 } });
    expect(byId(warn(t, 3), "risk-of-account").fired).toBe(true);
  });

  // Warning 4: Shares 7, buy 1.1, account 385, threshold 2.
  //   Exact: 7 x 1.1 = 7.7; 7.7 / 385 = 2%. Equal, so it does not fire.
  //   In doubles 7 x 1.1 = 7.700000000000001, so the double ratio is 2.0000000000000004.
  it("Warning 4 does not fire at exactly 2% when the doubles round up", () => {
    const t = trade({ account: 385, buyPrice: 1.1, stop: 1, target: 1.2, thresholds: { "size-of-account": 2 } });
    const w = byId(warn(t, 7), "size-of-account");
    expect(w.observed > w.threshold).toBe(true);
    expect(w.fired).toBe(false);
  });

  it("Warning 4 fires when the threshold is just under 2%", () => {
    const t = trade({ account: 385, buyPrice: 1.1, stop: 1, target: 1.2, thresholds: { "size-of-account": 1.99 } });
    expect(byId(warn(t, 7), "size-of-account").fired).toBe(true);
  });
});

describe("evaluateWarnings, Warnings 2, 3 and 5 on doubles", () => {
  const EPS = 1e-9;
  const observedOf = (id: WarningId): number => byId(warn(FIXTURE, FIXTURE_SHARES), id).observed;
  const withThreshold = (id: WarningId, value: number): boolean =>
    byId(warn(trade({ account: 500000, buyPrice: 1000, stop: 950, target: 1100, thresholds: { [id]: value } }), FIXTURE_SHARES), id).fired;

  for (const id of ["cost-of-target-profit", "cost-of-risk"] as const) {
    it(`${id} does not fire when the threshold equals the observed value`, () => {
      const o = observedOf(id);
      expect(withThreshold(id, o)).toBe(false);
    });
    it(`${id} fires for a threshold just below and not for one just above`, () => {
      const o = observedOf(id);
      expect(withThreshold(id, o * (1 - EPS))).toBe(true);
      expect(withThreshold(id, o * (1 + EPS))).toBe(false);
    });
  }

  it("reward-multiple does not fire when the threshold equals the observed value", () => {
    expect(withThreshold("reward-multiple", observedOf("reward-multiple"))).toBe(false);
  });

  it("reward-multiple fires for a threshold just above and not for one just below", () => {
    const o = observedOf("reward-multiple");
    expect(withThreshold("reward-multiple", o * (1 + EPS))).toBe(true);
    expect(withThreshold("reward-multiple", o * (1 - EPS))).toBe(false);
  });
});

describe("Feature: trade-checker-app, Property 9: Warnings are strict and carry their numbers", () => {
  // **Validates: Requirements 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 12.4**
  it("each Warning fires only strictly past its threshold", { timeout: 120_000 }, () => {
    const rng = makeRng(9);
    const CASES = 1500;
    const HUNDRED = 100n;
    let ran = 0;
    const fired: Record<WarningId, number> = { "risk-of-account": 0, "cost-of-target-profit": 0, "reward-multiple": 0, "size-of-account": 0, "cost-of-risk": 0 };
    const quiet: Record<WarningId, number> = { "risk-of-account": 0, "cost-of-target-profit": 0, "reward-multiple": 0, "size-of-account": 0, "cost-of-risk": 0 };
    for (let i = 0; i < CASES; i++) {
      const g = rng.pick(ALL_VALID_POSITIONS);
      const shares = rng.int(1, 60);
      // Hundredths of a percent, so the threshold is an exact short decimal.
      const hundredths1 = rng.int(1, 400);
      const hundredths4 = rng.int(1, 9000);
      const base = trade({
        account: g.account,
        buyPrice: g.buyPrice,
        stop: g.stop,
        target: g.target,
        profile: g.profile,
        settings: { ...DEFAULT_SETTINGS },
      });
      const p = positionOf(base, shares);
      // Thresholds for Warnings 2, 3 and 5 sit on either side of the observed value, so both outcomes occur.
      const pctFactor = (100 + (rng.int(0, 1) === 0 ? -1 : 1) * rng.int(1, 50)) / 100;
      const rStep = rng.int(1, 100) / 100;
      const t = trade({
        account: g.account,
        buyPrice: g.buyPrice,
        stop: g.stop,
        target: g.target,
        profile: g.profile,
        settings: { ...DEFAULT_SETTINGS },
        thresholds: {
          "risk-of-account": hundredths1 / 100,
          "size-of-account": hundredths4 / 100,
          "cost-of-target-profit": ((p.atTarget.roundTripTotal / p.grossTargetProfit) * 100) * pctFactor,
          "cost-of-risk": ((p.atStop.roundTripTotal / p.priceRisk) * 100) * pctFactor,
          "reward-multiple": p.rMultiple + (rng.int(0, 1) === 0 ? -rStep : rStep),
        },
      });
      const list = evaluateWarnings(t, p);
      ran++;
      for (const w of list) {
        if (w.fired) fired[w.id]++;
        else quiet[w.id]++;
      }

      expect(list.map((w) => w.id)).toEqual([...WARNING_IDS]);
      for (const w of list) {
        expect(w.threshold).toBe(t.thresholds[w.id]);
      }

      // BigInt reference for Warnings 1 and 4 (whole-number prices and account).
      const s = BigInt(shares);
      const acc = BigInt(g.account);
      const risk = s * BigInt(g.buyPrice - g.stop);
      const value = s * BigInt(g.buyPrice);
      expect(byId(list, "risk-of-account").fired).toBe(risk * HUNDRED * HUNDRED > BigInt(hundredths1) * acc);
      expect(byId(list, "size-of-account").fired).toBe(value * HUNDRED * HUNDRED > BigInt(hundredths4) * acc);

      // Doubles for Warnings 2, 3 and 5: the observed value is the compared double.
      const o2 = (p.atTarget.roundTripTotal / p.grossTargetProfit) * 100;
      const o3 = p.rMultiple;
      const o5 = (p.atStop.roundTripTotal / p.priceRisk) * 100;
      expect(byId(list, "cost-of-target-profit").observed).toBe(o2);
      expect(byId(list, "reward-multiple").observed).toBe(o3);
      expect(byId(list, "cost-of-risk").observed).toBe(o5);

      // Threshold equal to observed does not fire. Just below (above for R) fires. Just past does not.
      const delta = 1e-9;
      const probe = (id: WarningId, value: number): boolean => byId(evaluateWarnings({ ...t, thresholds: { ...t.thresholds, [id]: value } }, p), id).fired;
      expect(probe("cost-of-target-profit", o2)).toBe(false);
      expect(probe("cost-of-target-profit", o2 * (1 - delta))).toBe(true);
      expect(probe("cost-of-target-profit", o2 * (1 + delta))).toBe(false);
      expect(probe("cost-of-risk", o5)).toBe(false);
      expect(probe("cost-of-risk", o5 * (1 - delta))).toBe(true);
      expect(probe("cost-of-risk", o5 * (1 + delta))).toBe(false);
      expect(probe("reward-multiple", o3)).toBe(false);
      // The R-multiple can be negative on small positions, so the step is additive.
      const step = (o3 < 0 ? -o3 : o3 + 1) * delta;
      expect(probe("reward-multiple", o3 + step)).toBe(true);
      expect(probe("reward-multiple", o3 - step)).toBe(false);
    }
    expect(ran).toBeGreaterThan(0);
    for (const id of WARNING_IDS) {
      expect(fired[id]).toBeGreaterThan(0);
      expect(quiet[id]).toBeGreaterThan(0);
    }
  });
});
