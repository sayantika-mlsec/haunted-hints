import { describe, expect, it } from "vitest";
import { checkTrade } from "../../apps/trade-checker/src/check-trade";
import { DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import type { RuleError, RuleErrorCode } from "../../apps/trade-checker/src/rule-errors";
import { WARNING_IDS, type RawTradeInput } from "../../apps/trade-checker/src/trade-types";
import { BAD_VALUES, rawFromPosition, VALID_POSITIONS } from "./helpers/trade-grid";
import { makeRng } from "./helpers/rng";

// Base position: account 100000, buy 50, stop 45, target 60, default settings and thresholds.
const BASE_POSITION = VALID_POSITIONS["us-stock-etf"][0]!;
const BASE: RawTradeInput = rawFromPosition(BASE_POSITION);

function withField(field: keyof RawTradeInput, value: unknown): RawTradeInput {
  return { ...BASE, [field]: value };
}

function errorsOf(raw: RawTradeInput): readonly RuleError[] {
  const result = checkTrade(raw);
  return result.ok ? [] : result.errors;
}

// Rank of each code in the required order of the list.
const CODE_RANK: Readonly<Record<string, number>> = {
  "market-unknown": 0,
  "account-invalid": 1,
  "buy-price-invalid": 2,
  "stop-invalid": 3,
  "target-invalid": 4,
  "stop-not-below-buy": 5,
  "target-not-above-buy": 6,
  "settings-invalid": 7,
  "setting-invalid": 7,
  "risk-percent-invalid": 8,
  "threshold-invalid": 9,
  "shares-override-invalid": 10,
  "shares-override-exceeds-account": 10,
  "win-rate-invalid": 11,
};

describe("checkTrade on a valid input", () => {
  it("returns ok with the checked fields", () => {
    const result = checkTrade(BASE);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.trade.account).toBe(100000);
      expect(result.trade.sharesOverride).toBeNull();
      expect(result.trade.winRate).toBeNull();
      expect(result.trade.thresholds).toEqual(DEFAULT_THRESHOLDS);
    }
  });

  it("accepts a threshold above 100 for reward-multiple only", () => {
    expect(checkTrade(withField("thresholds", { ...DEFAULT_THRESHOLDS, "reward-multiple": 500 })).ok).toBe(true);
    expect(errorsOf(withField("thresholds", { ...DEFAULT_THRESHOLDS, "size-of-account": 101 }))).toEqual([
      { code: "threshold-invalid", path: "$.thresholds.size-of-account" },
    ]);
  });
});

describe("each code with a bad input and its path", () => {
  const cases: ReadonlyArray<readonly [RuleErrorCode, RawTradeInput, string]> = [
    ["market-unknown", withField("profile", "bogus"), "$.profile"],
    ["account-invalid", withField("account", 0), "$.account"],
    ["buy-price-invalid", withField("buyPrice", -1), "$.buyPrice"],
    ["stop-invalid", withField("stop", "5"), "$.stop"],
    ["target-invalid", withField("target", Infinity), "$.target"],
    ["stop-not-below-buy", withField("stop", 50), "$.stop"],
    ["target-not-above-buy", withField("target", 50), "$.target"],
    ["settings-invalid", withField("settings", null), "$.settings"],
    ["setting-invalid", withField("settings", { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: -1 }), "$.settings.usCommission"],
    ["risk-percent-invalid", withField("riskPercent", 101), "$.riskPercent"],
    ["threshold-invalid", withField("thresholds", { ...DEFAULT_THRESHOLDS, "cost-of-risk": 0 }), "$.thresholds.cost-of-risk"],
    ["shares-override-invalid", withField("sharesOverride", 3 / 2), "$.sharesOverride"],
    // 2001 shares x 50 = 100050, above the account 100000.
    ["shares-override-exceeds-account", withField("sharesOverride", 2001), "$.sharesOverride"],
    ["win-rate-invalid", withField("winRate", 101), "$.winRate"],
  ];

  for (const [code, raw, path] of cases) {
    it(`returns ${code} at ${path}`, () => {
      expect(errorsOf(raw)).toEqual([{ code, path }]);
    });
  }

  it("covers 14 of the 16 codes", () => {
    expect(new Set(cases.map((c) => c[0])).size).toBe(14);
  });

  it("tests the override against the account exactly", () => {
    // 2000 x 50 = 100000, equal to the account, so it is allowed.
    expect(checkTrade(withField("sharesOverride", 2000)).ok).toBe(true);
    // 3 shares x 1.1 = 3.3 on decimals, which is not above 3.3. In doubles 3 * 1.1 is 3.3000000000000003, so a float test would wrongly reject it.
    const raw = { ...BASE, account: 3.3, buyPrice: 1.1, stop: 1, target: 2, sharesOverride: 3 };
    expect(errorsOf(raw)).toEqual([]);
  });

  it("does not test the override against the account when the buy price is bad", () => {
    expect(errorsOf({ ...BASE, buyPrice: 0, stop: 0.5, target: 60, sharesOverride: 2001 })).toEqual([
      { code: "buy-price-invalid", path: "$.buyPrice" },
    ]);
  });
});

describe("several bad inputs", () => {
  it("returns every error in order with the win-rate error last", () => {
    const raw = makeAllBad();
    const codes = errorsOf(raw).map((e) => e.code);
    expect(codes).toEqual([
      "market-unknown",
      "account-invalid",
      "buy-price-invalid",
      "stop-invalid",
      "target-invalid",
      "settings-invalid",
      "risk-percent-invalid",
      "threshold-invalid",
      "shares-override-invalid",
      "win-rate-invalid",
    ]);
  });

  it("puts the ordering rules before the settings errors", () => {
    const raw = { ...BASE, stop: 60, target: 40, settings: null, riskPercent: 0, winRate: -1 };
    expect(errorsOf(raw)).toEqual([
      { code: "stop-not-below-buy", path: "$.stop" },
      { code: "target-not-above-buy", path: "$.target" },
      { code: "settings-invalid", path: "$.settings" },
      { code: "risk-percent-invalid", path: "$.riskPercent" },
      { code: "win-rate-invalid", path: "$.winRate" },
    ]);
  });

  it("lists thresholds in WARNING_IDS order", () => {
    const bad = { "risk-of-account": 0, "cost-of-target-profit": 0, "reward-multiple": 0, "size-of-account": 0, "cost-of-risk": 0 };
    expect(errorsOf(withField("thresholds", bad)).map((e) => e.path)).toEqual(WARNING_IDS.map((id) => "$.thresholds." + id));
  });

  it("does not throw when every field is missing", () => {
    const raw = {} as unknown as RawTradeInput;
    expect(() => checkTrade(raw)).not.toThrow();
    expect(errorsOf(raw).at(-1)).toEqual({ code: "win-rate-invalid", path: "$.winRate" });
  });
});

function makeAllBad(): RawTradeInput {
  return {
    profile: "bogus",
    account: 0,
    buyPrice: -1,
    stop: "5",
    target: null,
    settings: null,
    riskPercent: 0 / 0,
    thresholds: undefined,
    sharesOverride: 0,
    winRate: 101,
  };
}

describe("exponent-form numbers", () => {
  it("returns a result without throwing for 1e-7, 1e21 and 1e300 with a valid override", () => {
    const cases: readonly RawTradeInput[] = [
      { ...BASE, buyPrice: 1e-7, stop: 1e-8, target: 1e-6, sharesOverride: 1 },
      { ...BASE, account: 1e21, sharesOverride: 1 },
      { ...BASE, account: 1e300, buyPrice: 1e21, stop: 1e20, target: 1e22, sharesOverride: 1e5 },
      { ...BASE, account: 1e300, buyPrice: 1e300, stop: 1e299, target: 2e300, sharesOverride: 1 },
      { ...BASE, buyPrice: 1e300, stop: 1e299, target: 2e300, sharesOverride: 1 },
      { ...BASE, buyPrice: 1e-7, stop: 1e-8, target: 1e-6, account: 1e-7, sharesOverride: 1 },
    ];
    for (const raw of cases) {
      let result: ReturnType<typeof checkTrade> | undefined;
      expect(() => {
        result = checkTrade(raw);
      }).not.toThrow();
      expect(result).toBeDefined();
      if (result && !result.ok) expect(result.errors.length).toBeGreaterThan(0);
    }
    // 1 share x 1e300 is not above an account of 1e300, so it is accepted.
    expect(checkTrade(cases[3]!).ok).toBe(true);
    // 1 share x 1e300 is above the base account of 100000, so it is an error.
    expect(errorsOf(cases[4]!)).toEqual([{ code: "shares-override-exceeds-account", path: "$.sharesOverride" }]);
  });
});

describe("purity", () => {
  it("gives equal results for equal arguments", () => {
    const raw = makeAllBad();
    expect(checkTrade(raw)).toEqual(checkTrade(raw));
    expect(checkTrade(BASE)).toEqual(checkTrade({ ...BASE }));
  });

  it("does not change a frozen input", () => {
    const frozen = Object.freeze({
      ...BASE,
      settings: Object.freeze({ ...(BASE.settings as object) }),
      thresholds: Object.freeze({ ...DEFAULT_THRESHOLDS }),
    });
    const before = structuredClone(frozen);
    expect(() => checkTrade(frozen)).not.toThrow();
    expect(() => checkTrade(Object.freeze(makeAllBad()))).not.toThrow();
    expect(frozen).toEqual(before);
  });

  it("does not hand back the caller's settings or thresholds objects", () => {
    const result = checkTrade(BASE);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.trade.settings).not.toBe(BASE.settings);
      expect(result.trade.thresholds).not.toBe(BASE.thresholds);
    }
  });
});

interface FieldSpec {
  readonly field: keyof RawTradeInput;
  readonly values: readonly unknown[];
  readonly code: RuleErrorCode;
  readonly path: string;
  readonly apply?: (value: unknown) => RawTradeInput;
}

const FIELD_SPECS: readonly FieldSpec[] = [
  { field: "profile", values: BAD_VALUES.profile, code: "market-unknown", path: "$.profile" },
  { field: "account", values: BAD_VALUES.account, code: "account-invalid", path: "$.account" },
  { field: "buyPrice", values: BAD_VALUES.buyPrice, code: "buy-price-invalid", path: "$.buyPrice" },
  { field: "stop", values: BAD_VALUES.stop, code: "stop-invalid", path: "$.stop" },
  { field: "target", values: BAD_VALUES.target, code: "target-invalid", path: "$.target" },
  { field: "settings", values: BAD_VALUES.settings, code: "settings-invalid", path: "$.settings" },
  { field: "riskPercent", values: BAD_VALUES.riskPercent, code: "risk-percent-invalid", path: "$.riskPercent" },
  { field: "sharesOverride", values: BAD_VALUES.sharesOverride, code: "shares-override-invalid", path: "$.sharesOverride" },
  { field: "winRate", values: BAD_VALUES.winRate, code: "win-rate-invalid", path: "$.winRate" },
  ...(["indiaBrokerage", "indiaDpCharge", "usCommission"] as const).map(
    (name): FieldSpec => ({
      field: "settings",
      // Zero is a valid setting value (the rule is "not below zero"), so it is not a bad value here.
      values: BAD_VALUES.setting.filter((v) => v !== 0),
      code: "setting-invalid",
      path: "$.settings." + name,
      apply: (v) => withField("settings", { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0, [name]: v }),
    }),
  ),
  ...WARNING_IDS.map(
    (id): FieldSpec => ({
      field: "thresholds",
      values: BAD_VALUES.threshold,
      code: "threshold-invalid",
      path: "$.thresholds." + id,
      apply: (v) => withField("thresholds", { ...DEFAULT_THRESHOLDS, [id]: v }),
    }),
  ),
  ...WARNING_IDS.filter((id) => id !== "reward-multiple").map(
    (id): FieldSpec => ({
      field: "thresholds",
      values: BAD_VALUES.percentThresholdAbove100,
      code: "threshold-invalid",
      path: "$.thresholds." + id,
      apply: (v) => withField("thresholds", { ...DEFAULT_THRESHOLDS, [id]: v }),
    }),
  ),
];

describe("properties", () => {
  it("Feature: trade-checker-app, Property 1: Checking is deterministic, pure, and ordered", { timeout: 120_000 }, () => {
    // Validates: Requirements 2.4, 2.9
    const rng = makeRng(20240101);
    let cases = 0;
    for (let i = 0; i < 1500; i += 1) {
      let raw: RawTradeInput = BASE;
      const badCount = rng.int(0, 4);
      for (let k = 0; k < badCount; k += 1) {
        const spec = rng.pick(FIELD_SPECS);
        const value = rng.pick(spec.values);
        raw = spec.apply ? mergeApply(raw, spec.apply(value)) : { ...raw, [spec.field]: value };
      }
      const snapshot = structuredClone(raw);
      const first = checkTrade(raw);
      const second = checkTrade(raw);
      expect(second).toEqual(first);
      expect(raw).toEqual(snapshot);
      if (!first.ok) {
        const ranks = first.errors.map((e) => CODE_RANK[e.code] as number);
        expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
      }
      cases += 1;
    }
    expect(cases).toBeGreaterThan(0);
  });

  it("Feature: trade-checker-app, Property 2: A bad field gives its matching Rule_Error", { timeout: 120_000 }, () => {
    // Validates: Requirements 2.5, 2.6, 2.7, 2.8, 3.2, 3.8, 3.9, 7.2, 8.2
    const rng = makeRng(20240202);
    let cases = 0;
    for (const spec of FIELD_SPECS) {
      for (const value of spec.values) {
        const position = rng.pick(VALID_POSITIONS["us-stock-etf"].concat(VALID_POSITIONS["india-stock-delivery"], VALID_POSITIONS["india-etf-delivery"]));
        const base = rawFromPosition(position);
        const raw = spec.apply ? mergeApply(base, spec.apply(value)) : { ...base, [spec.field]: value };
        const result = checkTrade(raw);
        expect({ ok: result.ok, path: spec.path, value }).toEqual({ ok: false, path: spec.path, value });
        if (!result.ok) expect(result.errors).toContainEqual({ code: spec.code, path: spec.path });
        cases += 1;
      }
    }
    expect(cases).toBeGreaterThan(0);
  });
});

// spec.apply builds from BASE. Keep the fields of `applied` that differ from BASE, laid over `current`.
function mergeApply(current: RawTradeInput, applied: RawTradeInput): RawTradeInput {
  const merged: Record<string, unknown> = { ...current };
  for (const key of Object.keys(applied) as Array<keyof RawTradeInput>) {
    if (!Object.is(applied[key], BASE[key])) merged[key] = applied[key];
  }
  return merged as unknown as RawTradeInput;
}
