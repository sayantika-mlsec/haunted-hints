import { describe, expect, it } from "vitest";
import type { Catalogue, Catalogues } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import { ALLOWED_PLACEHOLDERS, buildRunEntries, runValues } from "../../apps/trade-checker/src/learn/run-entries";
import { partKey, runKey, templateKey, MISC_IDS, STEP_IDS } from "../../apps/trade-checker/src/learn/keys";
import { DEFAULT_SETTINGS, type Settings } from "../../apps/trade-checker/src/settings";

const ZERO_SETTINGS: Settings = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 };

// Fixture (India stock delivery, brokerage 0, DP charge 0, account 500,000, risk 1%,
// buy 1,000, stop 950, target 1,100): shares 100, buy side 118.7406,
// sell side at 1,100 = 0.001037406 x 110,000 = 114.11466, cost at target 232.85526,
// cost at stop 217.29417, break-even 1002.23.
const analysis = analyseTrade({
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
});
if (analysis.kind !== "ready") throw new Error("expected ready");

/** One fake template per contract row: its allowed names, each in braces, joined by spaces. */
function fakeCatalogue(prefix: string): Catalogue {
  const out: Catalogue = {};
  for (const step of STEP_IDS) {
    const parts = ["hint3", "solution", ...MISC_IDS[step].map((id) => `misc.${id}.reason`)];
    for (const part of parts) {
      const names = ALLOWED_PLACEHOLDERS[`${step}.${part}`] ?? [];
      out[templateKey(step, part)] = `${prefix} ${names.map((n) => `{${n}}`).join(" ")}`;
    }
  }
  return out;
}

/** The break-even text pieces. Each shows the amount it holds, so a test can see which pieces were used. */
function fakeParts(prefix: string): Catalogue {
  return {
    [partKey("hint3-rate")]: `${prefix}-R{sell-rate}`,
    [partKey("solution-sale-rate")]: `${prefix}-SR{sell-rate}`,
    [partKey("solution-sale-plain")]: `${prefix}-SP`,
    [partKey("buy-side")]: `${prefix}-B{buy-side-cost}`,
  };
}
const templates: Catalogues = {
  en: { ...fakeCatalogue("en"), ...fakeParts("en") },
  bn: { ...fakeCatalogue("bn"), ...fakeParts("bn") },
};


// Second case: the same trade with a DP charge of 15 on the sale.
// The DP charge is a flat amount on the sell side (india.ts adds settings.indiaDpCharge as is).
// Sell side at stop 950 = 98.55357 + 15 = 113.55357. Sell side at target 1,100 = 114.11466 + 15 = 129.11466.
const DP_SETTINGS: Settings = { indiaBrokerage: 0, indiaDpCharge: 15, usCommission: 0 };
const dpAnalysis = analyseTrade({
  profile: "india-stock-delivery",
  account: 500000,
  buyPrice: 1000,
  stop: 950,
  target: 1100,
  settings: DP_SETTINGS,
  riskPercent: DEFAULT_RISK_PERCENT,
  thresholds: DEFAULT_THRESHOLDS,
  sharesOverride: null,
  winRate: null,
});
if (dpAnalysis.kind !== "ready") throw new Error("expected ready");

// Not-found case, reused from break-even.test.ts: buy 5, Shares 1, default India settings.
// The limit is 2 x 5 = 10. Gross profit at 10 is 1 x (10 - 5) = 5. The default DP charge alone is
// above 5, so the profit at the limit is below zero and the search gives not-found.
const notFoundAnalysis = analyseTrade({
  profile: "india-stock-delivery",
  account: 1000,
  buyPrice: 5,
  stop: 4,
  target: 8,
  settings: DEFAULT_SETTINGS,
  riskPercent: DEFAULT_RISK_PERCENT,
  thresholds: DEFAULT_THRESHOLDS,
  sharesOverride: 1,
  winRate: null,
});
if (notFoundAnalysis.kind !== "ready") throw new Error("expected ready");

describe("run values, the Fixture", () => {
  it("gives all the hand-worked values", () => {
    const v = runValues(analysis);
    // account: 500,000 shown with two decimals.
    expect(v.account).toBe("500000.00");
    // risk-percent: 1 shown with two decimals.
    expect(v["risk-percent"]).toBe("1.00");
    // loss-per-share: 1,000 - 950 = 50.
    expect(v["loss-per-share"]).toBe("50.00");
    expect(v.buy).toBe("1000.00");
    expect(v.stop).toBe("950.00");
    expect(v.target).toBe("1100.00");
    // shares: risk 500,000 x 1% = 5,000; 5,000 / 50 = 100; afford 500,000 / 1,000 = 500; the least is 100.
    expect(v.shares).toBe("100");
    expect(v["risk-shares"]).toBe("100");
    expect(v["afford-shares"]).toBe("500");
    // price-risk: 100 x 50 = 5,000.
    expect(v["price-risk"]).toBe("5000.00");
    // cost-at-stop: buy side 118.7406 + sell side at 950 (0.001037406 x 95,000 = 98.55357)
    //   = 118.7406 + 98.55357 = 217.29417, so "217.29".
    expect(v["cost-at-stop"]).toBe("217.29");
    // cost-at-target: 118.7406 + 114.11466 = 232.85526, so "232.86".
    expect(v["cost-at-target"]).toBe("232.86");
    // gross: 100 x (1,100 - 1,000) = 10,000.
    expect(v.gross).toBe("10000.00");
    // net: 10,000 - 232.85526 = 9767.14474, so "9767.14".
    expect(v.net).toBe("9767.14");
    // buy-side-cost: STT 100 + exchange 3.07 + SEBI 0.1 + GST 0.5706 + stamp duty 15 = 118.7406, so "118.74".
    expect(v["buy-side-cost"]).toBe("118.74");
    // sell-side-cost: 0.001037406 x 110,000 = 114.11466, so "114.11".
    expect(v["sell-side-cost"]).toBe("114.11");
    // sell-rate: 0.001037406 x 100 = 0.1037406 percent, six decimals "0.103741".
    expect(v["sell-rate"]).toBe("0.103741");
    // sell-flat-cost: 98.55357 - 0.001037406 x 100 x 950 = 98.55357 - 98.55357 = 0.
    expect(v["sell-flat-cost"]).toBe("0.00");
    // break-even: 100,118.7406 / 99.8962594 = 1002.227122, up to the grid 1002.23.
    expect(v["break-even"]).toBe("1002.23");
    // buy-price-cost: buy side 118.7406 + sell side at 1,000 (0.001037406 x 100,000 = 103.7406) = 222.4812, so "222.48".
    expect(v["buy-price-cost"]).toBe("222.48");
  });

  it("holds exactly the names of the placeholder contract", () => {
    // rate-part, sale-part and buy-part are break-even text pieces built in buildRunEntries, not run values.
    // The pieces fill sell-rate and buy-side-cost, so those two are run values.
    const PIECES = ["rate-part", "sale-part", "buy-part"];
    const names = new Set([...Object.values(DESIGN_TABLE).flat().filter((n) => !PIECES.includes(n)), "sell-rate", "buy-side-cost"]);
    expect(Object.keys(runValues(analysis)).sort()).toEqual([...names].sort());
  });

  it("gives a non-zero sell-flat-cost when the DP charge is 15", () => {
    const v = runValues(dpAnalysis);
    // sellRate = (129.11466 - 113.55357) / (100 x (1,100 - 950)) = 15.56109 / 15,000 = 0.001037406.
    // sell-flat-cost = 113.55357 - 0.001037406 x 100 x 950 = 113.55357 - 98.55357 = 15, so "15.00".
    expect(v["sell-flat-cost"]).toBe("15.00");
    // sell-rate is unchanged: the flat DP charge does not move the rate.
    expect(v["sell-rate"]).toBe("0.103741");
    // cost-at-stop: 118.7406 + 113.55357 = 232.29417, so "232.29".
    expect(v["cost-at-stop"]).toBe("232.29");
  });
});

/** The placeholder table of design.md ("Placeholder contract"), typed by hand. */
const DESIGN_TABLE: Record<string, string[]> = {
  "shares.hint3": ["account", "risk-percent", "loss-per-share", "buy"],
  "shares.solution": ["risk-shares", "afford-shares", "shares"],
  "shares.misc.forgot-afford-limit.reason": ["risk-shares", "afford-shares"],
  "shares.misc.forgot-risk-limit.reason": ["risk-shares", "afford-shares"],
  "price-risk.hint3": ["shares", "buy", "stop"],
  "price-risk.solution": ["shares", "buy", "stop", "price-risk"],
  "price-risk.misc.one-share-only.reason": ["loss-per-share", "shares"],
  "price-risk.misc.costs-in-1r.reason": ["cost-at-stop"],
  "net-target-profit.hint3": ["shares", "buy", "target", "cost-at-target"],
  "net-target-profit.solution": ["gross", "cost-at-target", "net"],
  "net-target-profit.misc.forgot-costs.reason": ["cost-at-target"],
  "net-target-profit.misc.forgot-sell-side.reason": ["sell-side-cost"],
  "break-even.hint3": ["shares", "buy", "sell-flat-cost", "rate-part", "buy-part"],
  "break-even.solution": ["break-even", "buy", "shares", "sell-flat-cost", "sale-part", "buy-part"],
  "break-even.misc.forgot-sell-side.reason": ["sell-side-cost"],
  "break-even.misc.costed-on-buy-price.reason": ["buy-price-cost"],
};

describe("ALLOWED_PLACEHOLDERS", () => {
  it("equals the design table: same keys, same names per key", () => {
    expect(Object.keys(ALLOWED_PLACEHOLDERS).sort()).toEqual(Object.keys(DESIGN_TABLE).sort());
    for (const [key, names] of Object.entries(DESIGN_TABLE)) {
      expect([...(ALLOWED_PLACEHOLDERS[key] ?? [])].sort()).toEqual([...names].sort());
    }
  });
});

describe("buildRunEntries, the Fixture", () => {
  const built = buildRunEntries(analysis, templates);
  const expectedKeys = STEP_IDS.flatMap((step) =>
    ["hint3", "solution", ...MISC_IDS[step].map((id) => `misc.${id}.reason`)].map((part) => runKey(step, part)),
  );

  it("builds every run key in both languages", () => {
    expect(Object.keys(built.en).sort()).toEqual([...expectedKeys].sort());
    expect(Object.keys(built.bn).sort()).toEqual([...expectedKeys].sort());
  });

  it("leaves no brace in any filled text", () => {
    for (const lang of ["en", "bn"] as const) {
      for (const entry of Object.values(built[lang])) {
        const text = typeof entry === "string" ? entry : entry.text;
        expect(text.includes("{")).toBe(false);
      }
    }
  });

  it("fills the break-even solution with the Fixture values", () => {
    expect(built.en[runKey("break-even", "solution")]).toBe("en \u20B91002.23 \u20B91000.00 100 \u20B90.00 en-SR0.103741  en-B\u20B9118.74");
  });

  it("marks every Bengali entry needs-review and keeps English plain", () => {
    for (const entry of Object.values(built.bn)) {
      expect(typeof entry).toBe("object");
      if (typeof entry === "object") expect(entry.review).toBe("needs-review");
    }
    for (const entry of Object.values(built.en)) expect(typeof entry).toBe("string");
  });

  it("fills the break-even solution with a non-zero sell-flat-cost", () => {
    const out = buildRunEntries(dpAnalysis, templates);
    // Same trade with DP 15. Break-even working:
    // 99.8962594 x P = 100,000 + 118.7406 + 15 = 100,133.7406
    // P = 100,133.7406 / 99.8962594 = 1002.3773, so the grid price is 1002.38.
    expect(out.en[runKey("break-even", "solution")]).toBe("en \u20B91002.38 \u20B91000.00 100 \u20B915.00 en-SR0.103741  en-B\u20B9118.74");
    expect(runValues(dpAnalysis)["break-even"]).toBe("1002.38");
  });

  const key = templateKey("price-risk", "hint3");
  for (const lang of ["en", "bn"] as const) {
    it(`throws naming the key when the ${lang} template is missing`, () => {
      const without: Catalogue = { ...templates[lang] };
      delete without[key];
      const bad: Catalogues = { ...templates, [lang]: without };
      expect(() => buildRunEntries(analysis, bad)).toThrow(`missing-template:${lang}:${key}`);
    });

    it(`throws naming the key and the name when the ${lang} template uses a name outside the contract`, () => {
      const bad: Catalogues = { ...templates, [lang]: { ...templates[lang], [key]: "{shares} {nope}" } };
      expect(() => buildRunEntries(analysis, bad)).toThrow(key);
      expect(() => buildRunEntries(analysis, bad)).toThrow(`name-outside-contract:${lang}:${key}:nope`);
    });
  }
});

describe("buildRunEntries, break-even working with zero amounts", () => {
  // Same trade with the price-linked rate set to 0 (shown 0.000000) and the buy-side cost set to 0 (shown 0.00).
  const zero = {
    ...analysis,
    position: { ...analysis.position, sellRate: 0, atTarget: { ...analysis.position.atTarget, buySideTotal: 0 } },
  };
  it("leaves out the (1 - rate%) factor and the buy-side cost when each shows as zero", () => {
    const out = buildRunEntries(zero, templates);
    expect(out.en[runKey("break-even", "solution")]).toBe("en \u20B91002.23 \u20B91000.00 100 \u20B90.00 en-SP ");
    expect(out.en[runKey("break-even", "hint3")]).toBe("en 100 \u20B91000.00 \u20B90.00  ");
  });
  it("keeps each piece that shows a non-zero amount", () => {
    const rateOnly = { ...zero, position: { ...zero.position, sellRate: 0.001037406 } };
    expect(buildRunEntries(rateOnly, templates).en[runKey("break-even", "hint3")]).toBe("en 100 \u20B91000.00 \u20B90.00  en-R0.103741 ");
    expect(partKey("buy-side")).toBe("trade.learn.part.break-even.buy-side");
  });
});
describe("buildRunEntries, break-even not found", () => {
  it("leaves out break-even.solution in both languages and builds every other run key", () => {
    expect(notFoundAnalysis.kind === "ready" && notFoundAnalysis.breakEven.status).toBe("not-found");
    const out = buildRunEntries(notFoundAnalysis, templates);
    const all = STEP_IDS.flatMap((step) =>
      ["hint3", "solution", ...MISC_IDS[step].map((id) => `misc.${id}.reason`)].map((part) => runKey(step, part)),
    );
    const missing = runKey("break-even", "solution");
    // Only the break-even answer is unavailable. The other part that uses it is also left out:
    // none besides break-even.solution lists {break-even}, so exactly one key is absent.
    const expected = all.filter((k) => k !== missing).sort();
    expect(Object.keys(out.en).sort()).toEqual(expected);
    expect(Object.keys(out.bn).sort()).toEqual(expected);
  });
});
