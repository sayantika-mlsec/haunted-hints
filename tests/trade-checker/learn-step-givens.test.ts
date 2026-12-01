import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import type { Catalogues } from "skeleton";
import { analyseTrade, type Analysis } from "../../apps/trade-checker/src/analyse";
import { DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import { LEARN_STATIC_KEYS, STEP_GIVEN_IDS, givenKey, templateKey } from "../../apps/trade-checker/src/learn/keys";
import { buildLearnPlan } from "../../apps/trade-checker/src/learn/plan";
import { ALLOWED_PLACEHOLDERS, runValues, type ReadyAnalysis } from "../../apps/trade-checker/src/learn/run-entries";
import type { StepId } from "../../apps/trade-checker/src/learn/keys";
import { fakeCatalogues } from "./helpers/fake-catalogues";
import { makeRaw } from "./helpers/trade-grid";

function templates(): Catalogues {
  const names: Record<string, readonly string[]> = {};
  for (const [part, list] of Object.entries(ALLOWED_PLACEHOLDERS)) {
    const dot = part.indexOf(".");
    names[templateKey(part.slice(0, dot) as StepId, part.slice(dot + 1))] = list;
  }
  return fakeCatalogues(LEARN_STATIC_KEYS, names);
}

function ready(sharesOverride: number | null): ReadyAnalysis {
  const a: Analysis = analyseTrade(
    makeRaw({
      profile: "india-stock-delivery",
      account: 500000,
      buyPrice: 1000,
      stop: 950,
      target: 1100,
      settings: { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 },
      riskPercent: DEFAULT_RISK_PERCENT,
      thresholds: DEFAULT_THRESHOLDS,
      sharesOverride,
      winRate: null,
    }),
  );
  if (a.kind !== "ready") throw new Error(`expected ready, got ${a.kind}`);
  return a;
}

describe("per-step givens of the learning plan", () => {
  // Worked example (India stock delivery, brokerage 0, DP charge 0, account 500,000, risk 1%,
  // buy 1,000, stop 950, target 1,100, 100 shares):
  //   buy side 118.7406, sell side at the target 114.11466
  //   cost if sold at target = 118.7406 + 114.11466 = 232.85526, shown as 232.86
  //   buy-side cost shown as 118.74
  //   risk per trade = 1 (percent), shown as 1.00
  const analysis = ready(null);
  const plan = buildLearnPlan(analysis, templates());
  const text = (id: StepId, given: string): string => {
    const g = plan.stepGivens[id]!.find((x) => x.id === given)!;
    return displayNumber(g.value, g.decimals);
  };

  it("gives the cost if sold at the target on the profit step", () => {
    expect(plan.stepGivens["net-target-profit"]!.map((g) => g.id)).toEqual(["cost-at-target"]);
    expect(text("net-target-profit", "cost-at-target")).toBe("232.86");
    expect(plan.stepGivens["net-target-profit"]![0]!.unit).toBe("\u20b9");
  });

  it("gives the sell rate, the flat sell cost and the buy-side cost on the break-even step", () => {
    const values = runValues(analysis);
    expect(plan.stepGivens["break-even"]!.map((g) => g.id)).toEqual(["sell-rate", "sell-flat-cost", "buy-side-cost"]);
    expect(text("break-even", "sell-rate")).toBe(values["sell-rate"]);
    expect(plan.stepGivens["break-even"]![0]!.decimals).toBe(6);
    expect(text("break-even", "sell-flat-cost")).toBe(values["sell-flat-cost"]);
    expect(text("break-even", "buy-side-cost")).toBe("118.74");
  });

  it("gives the risk per trade on the shares step, with the percent unit and no loss per share", () => {
    expect(plan.stepGivens.shares!.map((g) => g.id)).toEqual(["risk-per-trade"]);
    expect(text("shares", "risk-per-trade")).toBe("1.00");
    expect(plan.stepGivens.shares![0]!.unit).toBe("%");
  });

  it("leaves the price-risk step without extra givens", () => {
    expect(plan.stepGivens["price-risk"]).toBeUndefined();
  });

  it("leaves out the shares step givens when the learner sets the share count", () => {
    expect(buildLearnPlan(ready(100), templates()).stepGivens.shares).toBeUndefined();
  });

  it("lists a label key for every given id", () => {
    for (const id of STEP_GIVEN_IDS) expect(LEARN_STATIC_KEYS).toContain(givenKey(id));
    const all = Object.values(plan.stepGivens).flatMap((list) => list!.map((g) => g.labelKey));
    for (const key of all) expect(LEARN_STATIC_KEYS).toContain(key);
  });
});
