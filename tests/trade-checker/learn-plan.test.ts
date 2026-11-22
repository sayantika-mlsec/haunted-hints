import { describe, expect, it } from "vitest";
import {
  DEMO_BUDGET,
  assertMisconceptionsMatch,
  checkAnswer,
  createLessonEngine,
  displayNumber,
  validateLesson,
  withinTolerance,
} from "skeleton";
import type { Catalogues, ProblemConfig } from "skeleton";
import { PROFILES } from "../../apps/trade-checker/fees/types";
import { analyseTrade, type Analysis } from "../../apps/trade-checker/src/analyse";
import { handBreakEven } from "../../apps/trade-checker/src/break-even";
import { ASSUMPTION_APPLIES, CURRENCY_SYMBOL } from "../../apps/trade-checker/src/currency";
import { DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import { SCOPE_NOTE_KEY } from "../../apps/trade-checker/src/keys";
import { LEARN_STATIC_KEYS, MISC_IDS, STEP_IDS, runKey, templateKey } from "../../apps/trade-checker/src/learn/keys";
import { buildLearnPlan, type LearnPlan } from "../../apps/trade-checker/src/learn/plan";
import { ALLOWED_PLACEHOLDERS, runValues, type ReadyAnalysis } from "../../apps/trade-checker/src/learn/run-entries";
import { DEFAULT_SETTINGS, type Settings } from "../../apps/trade-checker/src/settings";
import { fakeCatalogues } from "./helpers/fake-catalogues";
import { ALL_VALID_POSITIONS, makeRaw, rawFromPosition } from "./helpers/trade-grid";

const ZERO_SETTINGS: Settings = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 };
// Half a cent, the tolerance the plan uses for money answers.
const MONEY_TOLERANCE = 0.005;

/** Fake templates: each template key holds its allowed names in braces. */
function templatePlaceholders(): Record<string, readonly string[]> {
  const out: Record<string, readonly string[]> = {};
  for (const [part, names] of Object.entries(ALLOWED_PLACEHOLDERS)) {
    const dot = part.indexOf(".");
    out[templateKey(part.slice(0, dot) as (typeof STEP_IDS)[number], part.slice(dot + 1))] = names;
  }
  return out;
}

const TEMPLATES: Catalogues = fakeCatalogues(LEARN_STATIC_KEYS, templatePlaceholders());

function ready(raw: ReturnType<typeof makeRaw>): ReadyAnalysis {
  const a: Analysis = analyseTrade(raw);
  if (a.kind !== "ready") throw new Error(`expected ready, got ${a.kind}`);
  return a;
}

/** Static fake keys plus the plan's run entries, so validateLesson sees every key. */
function catalogueFor(analysis: ReadyAnalysis, plan: LearnPlan): Catalogues {
  const extra = ASSUMPTION_APPLIES(analysis.trade.profile);
  const base = fakeCatalogues([...LEARN_STATIC_KEYS, ...extra]);
  return {
    en: { ...base.en, ...plan.runEntries.en },
    bn: { ...base.bn, ...plan.runEntries.bn },
  };
}

function fixtureRaw(sharesOverride: number | null, settings: Settings = ZERO_SETTINGS) {
  return makeRaw({
    profile: "india-stock-delivery",
    account: 500000,
    buyPrice: 1000,
    stop: 950,
    target: 1100,
    settings,
    riskPercent: DEFAULT_RISK_PERCENT,
    thresholds: DEFAULT_THRESHOLDS,
    sharesOverride,
    winRate: null,
  });
}

function idsOf(plan: LearnPlan, step: string): string[] {
  const s = plan.lesson.problems[0]!.steps.find((x) => x.id === step);
  return s === undefined ? [] : s.misconceptions.map((m) => m.id);
}

describe("buildLearnPlan, the Fixture", () => {
  // Fixture (India stock delivery, brokerage 0, DP charge 0, account 500,000, risk 1%,
  // buy 1,000, stop 950, target 1,100): risk 500,000 x 1% = 5,000, per share 50, riskShares 100,
  // affordable 500, Shares 100. Price risk 100 x 50 = 5,000. Buy side 118.7406, sell side at
  // 1,100 = 114.11466, so the cost at target is 232.85526 and net target profit is
  // 10,000 - 232.85526 = 9767.14474. Break-even 1002.23.
  const analysis = ready(fixtureRaw(null));
  const plan = buildLearnPlan(analysis, TEMPLATES);
  const problem = plan.lesson.problems[0]!;

  it("has four steps in order with the hand-worked answers", () => {
    expect(plan.steps.map((s) => s.id)).toEqual(["shares", "price-risk", "net-target-profit", "break-even"]);
    expect(plan.steps.map((s) => s.answerText)).toEqual(["100", "5000.00", "9767.14", "1002.23"]);
    expect(plan.steps.map((s) => s.unit)).toEqual([null, "₹", "₹", "₹"]);
    expect(problem.steps.map((s) => s.tolerance.kind === "absolute" && displayNumber(s.tolerance.value, 3))).toEqual([
      "0.000",
      "0.005",
      "0.005",
      "0.005",
    ]);
  });

  it("states the budget, the assumptions and the problem ids", () => {
    expect(problem.budget).toBe(DEMO_BUDGET);
    expect(problem.id).toBe("trade-position");
    expect(problem.problemType).toBe("trade-costs");
    expect(plan.lesson.id).toBe("trade-learn");
    expect(problem.assumptionKeys).toEqual([SCOPE_NOTE_KEY, ...ASSUMPTION_APPLIES("india-stock-delivery")]);
  });

  it("gives four givens, with no shares given, and a currency unit on each", () => {
    expect(problem.givens.map((g) => g.id)).toEqual(["account", "buy-price", "stop", "target"]);
    expect(problem.givens.every((g) => g.unit === "₹")).toBe(true);
  });

  it("gives 0 decimals for shares and 2 for everything else", () => {
    expect(plan.decimalsFor("shares")).toBe(0);
    expect(plan.decimalsFor("price-risk")).toBe(2);
    expect(plan.decimalsFor("account")).toBe(2);
  });

  it("keeps the checks that sit outside the tolerance and drops the one equal to the answer", () => {
    // shares: forgot-afford-limit is riskShares = 100, equal to the answer, so it is dropped.
    //   forgot-risk-limit is affordableShares = 500 and is kept.
    expect(idsOf(plan, "shares")).toEqual(["forgot-risk-limit"]);
    // price-risk: one share 1,000 - 950 = 50; with costs 5,000 + 217.29417 = 5217.29417. Both kept.
    expect(idsOf(plan, "price-risk")).toEqual(["one-share-only", "costs-in-1r"]);
    // net target profit: gross 10,000; gross - buy side = 10,000 - 118.7406 = 9881.2594. Both kept.
    expect(idsOf(plan, "net-target-profit")).toEqual(["forgot-costs", "forgot-sell-side"]);
    expect(idsOf(plan, "break-even")).toEqual(["forgot-sell-side", "costed-on-buy-price"]);
  });

  it("keeps costed-on-buy-price because its gap to the answer is above 0.005", () => {
    // Wrong answer: 1,000 + 222.4812 / 100 = 1000 + 2.224812 = 1002.224812.
    // The answer is the grid price 1002.23. Gap: 1002.23 - 1002.224812 = 0.005188, above 0.005.
    const step = problem.steps.find((s) => s.id === "break-even")!;
    const check = step.misconceptions.find((m) => m.id === "costed-on-buy-price")!;
    expect(displayNumber(check.wrongAnswer, 6)).toBe("1002.224812");
    expect(displayNumber(step.answer.value - check.wrongAnswer, 6)).toBe("0.005188");
    // forgot-sell-side: 1,000 + 118.7406 / 100 = 1001.187406.
    const other = step.misconceptions.find((m) => m.id === "forgot-sell-side")!;
    expect(displayNumber(other.wrongAnswer, 6)).toBe("1001.187406");
  });

  it("points each check at its name key and run-time reason key", () => {
    const check = problem.steps[3]!.misconceptions[1]!;
    expect(check.nameKey).toBe("trade.learn.break-even.misc.costed-on-buy-price.name");
    expect(check.reasonKey).toBe(runKey("break-even", "misc.costed-on-buy-price.reason"));
    expect(problem.steps[3]!.hint3Key).toBe(runKey("break-even", "hint3"));
    expect(problem.steps[3]!.solutionKey).toBe(runKey("break-even", "solution"));
  });

  it("passes validateLesson", () => {
    expect(validateLesson(plan.lesson, catalogueFor(analysis, plan))).toEqual([]);
  });

  it("shows the named misconception for each wrong answer", () => {
    for (const step of problem.steps) {
      for (const m of step.misconceptions) {
        const out = checkAnswer(step, m.wrongAnswer, step.answer.unit);
        expect(out.kind === "wrong" && out.misconception !== null && out.misconception.id).toBe(m.id);
        if (out.kind === "wrong" && out.misconception !== null) {
          expect(out.misconception.nameKey).toBe(m.nameKey);
          expect(out.misconception.reasonKey).toBe(m.reasonKey);
        }
      }
    }
    expect(() => assertMisconceptionsMatch(problem)).not.toThrow();
  });
});

describe("buildLearnPlan, shares override", () => {
  const analysis = ready(fixtureRaw(100));
  const plan = buildLearnPlan(analysis, TEMPLATES);

  it("leaves out the shares step and adds a shares given with no unit", () => {
    expect(plan.steps.map((s) => s.id)).toEqual(["price-risk", "net-target-profit", "break-even"]);
    const given = plan.lesson.problems[0]!.givens.find((g) => g.id === "shares")!;
    expect(given.unit).toBeNull();
    expect(displayNumber(given.value, 0)).toBe("100");
  });
});

describe("buildLearnPlan, costs inside the tolerance", () => {
  // India stock delivery, zero settings, 1 share, buy 1, stop 0.5, target 2.
  // Price risk = 1 x (1 - 0.5) = 0.5, equal to the one-share wrong answer (1 - 0.5), so it is dropped.
  // Costs are a fraction of a cent: statutory charges are about 0.1% of 1 + 0.5, so the cost at the stop
  // is under 0.005 and costs-in-1r (0.5 + cost) is inside the tolerance of 0.5. The same holds at
  // the target, so forgot-costs and forgot-sell-side are inside the tolerance of the net profit.
  const analysis = ready(
    makeRaw({
      profile: "india-stock-delivery",
      account: 1000,
      buyPrice: 1,
      stop: 0.5,
      target: 2,
      settings: ZERO_SETTINGS,
      riskPercent: DEFAULT_RISK_PERCENT,
      thresholds: DEFAULT_THRESHOLDS,
      sharesOverride: 1,
      winRate: null,
    }),
  );
  const plan = buildLearnPlan(analysis, TEMPLATES);

  it("drops the checks that overlap the correct answer", () => {
    expect(analysis.position.atStop.roundTripTotal < 0.005).toBe(true);
    expect(analysis.position.atTarget.roundTripTotal < 0.005).toBe(true);
    expect(idsOf(plan, "price-risk")).toEqual([]);
    expect(idsOf(plan, "net-target-profit")).toEqual([]);
  });

  it("still passes validateLesson", () => {
    expect(validateLesson(plan.lesson, catalogueFor(analysis, plan))).toEqual([]);
  });
});

describe("buildLearnPlan, break-even step left out", () => {
  it("drops the step when the hand formula misses the searched price by more than 0.005", () => {
    // Search the US grid with small share counts for a position where the SEC cent rounding moves
    // the sell side off the straight line. The plan then has no break-even step.
    let dropped = 0;
    for (const p of ALL_VALID_POSITIONS.filter((x) => x.profile === "us-stock-etf")) {
      for (const override of [1, 2, 3]) {
        const a = ready({ ...rawFromPosition(p), sharesOverride: override });
        const plan = buildLearnPlan(a, TEMPLATES);
        const has = plan.steps.some((s) => s.id === "break-even");
        if (!has) {
          dropped += 1;
          expect(plan.steps.map((s) => s.id)).toEqual(["price-risk", "net-target-profit"]);
          expect(validateLesson(plan.lesson, catalogueFor(a, plan))).toEqual([]);
        }
      }
    }
    expect(dropped).toBeGreaterThan(0);
  });

  it("drops the step when the search is not-found", () => {
    // Buy 5, 1 share, default India settings: the DP charge alone is above the 5 gross at the limit.
    const a = ready(
      makeRaw({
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
      }),
    );
    expect(a.breakEven.status).toBe("not-found");
    const plan = buildLearnPlan(a, TEMPLATES);
    expect(plan.steps.some((s) => s.id === "break-even")).toBe(false);
  });
});

describe("hint ladder through the engine", () => {
  it("shows hint 1, hint 2, hint 3, then the step, and ends with all steps solved", () => {
    // Override 100 on the Fixture: three steps. Budget is DEMO_BUDGET.
    // Step 1 (price-risk): four wrong tries (0.5 matches no check) = hint 1, hint 2, hint 3, step shown.
    // That uses 4 of the DEMO_BUDGET tries. Steps 2 and 3 are then answered correctly.
    const analysis = ready(fixtureRaw(100));
    const plan = buildLearnPlan(analysis, TEMPLATES);
    const made = createLessonEngine(plan.lesson, catalogueFor(analysis, plan), "en");
    if (!made.ok) throw new Error("engine not created");
    const engine = made.engine;
    engine.nextPhase();
    engine.nextPhase();
    engine.nextPhase();
    expect(engine.getState().phase).toBe("practise");

    const steps = plan.lesson.problems[0]!.steps;
    const first = steps[0]!;
    const seen: (string | null)[] = [];
    for (let i = 0; i < 3; i += 1) {
      engine.submit("0.5", first.answer.unit);
      seen.push(engine.getState().feedback?.hintKey ?? null);
    }
    expect(seen).toEqual([first.hint1Key, first.hint2Key, first.hint3Key]);
    expect(engine.getState().hintLevel).toBe(3);

    engine.submit("0.5", first.answer.unit);
    expect(engine.getState().answerState).toBe("revealed");
    expect(engine.getState().stepStatus).toEqual(["revealed", "unresolved", "unresolved"]);
    expect(engine.getState().budgetRemaining).toBe(DEMO_BUDGET - 4);

    engine.advance();
    expect(engine.getState().hintLevel).toBe(0);
    expect(engine.getState().budgetRemaining).toBe(DEMO_BUDGET - 4);

    for (const step of plan.steps.slice(1)) {
      expect(engine.submit(String(step.answer), step.unit).ok).toBe(true);
      expect(engine.getState().answerState).toBe("correct");
      engine.advance();
    }
    expect(engine.getState().phase).toBe("completed");
  });
});

// Feature: trade-checker-app, Property 10: the learning plan is a valid lesson with correct steps and checks
describe("Property 10: the learning plan", () => {
  const overrides: (number | null)[] = [null, 1, 7, 100];
  const cases = ALL_VALID_POSITIONS.flatMap((p) => overrides.map((o) => ({ p, o })));
  let ran = 0;
  let breakEvenKept = 0;
  let breakEvenDropped = 0;
  const keptCounts = new Map<string, number>();

  /** Every Property 10 check for one ready analysis and the shares override it was built with. */
  function checkPlanProperties(a: ReadyAnalysis, o: number | null): void {
    const plan = buildLearnPlan(a, TEMPLATES);
    const problem = plan.lesson.problems[0]!;
    ran += 1;

    // Break-even step exactly when the search found a price and the hand formula is within tolerance of it.
    const hand = handBreakEven(
      { profile: a.trade.profile, settings: a.trade.settings, shares: a.position.shares, buyPrice: a.trade.buyPrice },
      a.position,
    );
    const expectedBreakEven =
      a.breakEven.status === "found" &&
      hand !== null &&
      withinTolerance(hand, a.breakEven.price, { kind: "absolute", value: MONEY_TOLERANCE });
    expect(plan.steps.some((s) => s.id === "break-even")).toBe(expectedBreakEven);
    if (expectedBreakEven) breakEvenKept += 1;
    else breakEvenDropped += 1;
    for (const step of problem.steps) {
      for (const m of step.misconceptions) {
        const k = `${step.id}/${m.id}`;
        keptCounts.set(k, (keptCounts.get(k) ?? 0) + 1);
      }
    }

    // Valid lesson against the fake catalogues.
    expect(validateLesson(plan.lesson, catalogueFor(a, plan))).toEqual([]);

    // Shares step if and only if the override is empty.
    expect(plan.steps.some((s) => s.id === "shares")).toBe(o === null);

    // Answers equal the outputs.
    const by = new Map(plan.steps.map((s) => [s.id, s.answer] as const));
    if (o === null) expect(by.get("shares")).toBe(a.position.shares);
    expect(by.get("price-risk")).toBe(a.position.priceRisk);
    expect(by.get("net-target-profit")).toBe(a.position.netTargetProfit);
    if (a.breakEven.status === "found" && by.has("break-even")) {
      expect(by.get("break-even")).toBe(a.breakEven.price);
    }
    expect(plan.steps.every((s) => s.unit === (s.id === "shares" ? null : CURRENCY_SYMBOL[a.trade.profile]))).toBe(true);

    // Kept checks sit outside the tolerance of the answer and of each earlier kept check.
    for (const step of problem.steps) {
      step.misconceptions.forEach((m, i) => {
        expect(withinTolerance(m.wrongAnswer, step.answer.value, step.tolerance)).toBe(false);
        for (const earlier of step.misconceptions.slice(0, i)) {
          expect(withinTolerance(m.wrongAnswer, earlier.wrongAnswer, step.tolerance)).toBe(false);
        }
        // Every kept check shows its own misconception.
        const out = checkAnswer(step, m.wrongAnswer, step.answer.unit);
        expect(out.kind === "wrong" && out.misconception !== null && out.misconception.id).toBe(m.id);
      });
      // Only ids from the design table appear.
      const stepId = step.id as (typeof STEP_IDS)[number];
      for (const m of step.misconceptions) expect(MISC_IDS[stepId]).toContain(m.id);
    }
    expect(() => assertMisconceptionsMatch(problem as ProblemConfig)).not.toThrow();
  }

  // Extra positions exist because the shared grid never has an affordability-limited position.
  const EXTRA_POSITIONS: { raw: ReturnType<typeof makeRaw>; override: number | null }[] = [
    {
      // Extra position 1: India stock delivery, account 100,000, buy 100, stop 99.5, target 101.
      // Risk 100,000 x 1% = 1,000; loss per share 100 - 99.5 = 0.5; riskShares 1,000 / 0.5 = 2,000;
      // affordableShares floor(100,000 / 100) = 1,000; shares = min(2,000, 1,000) = 1,000.
      raw: makeRaw({
        profile: "india-stock-delivery",
        account: 100000,
        buyPrice: 100,
        stop: 99.5,
        target: 101,
        settings: ZERO_SETTINGS,
        riskPercent: DEFAULT_RISK_PERCENT,
        thresholds: DEFAULT_THRESHOLDS,
        sharesOverride: null,
        winRate: null,
      }),
      override: null,
    },
  ];

  it("holds on every grid position, with and without a shares override", { timeout: 120_000 }, () => {
    for (const { p, o } of cases) checkPlanProperties(ready({ ...rawFromPosition(p), sharesOverride: o }), o);
    for (const { raw, override } of EXTRA_POSITIONS) checkPlanProperties(ready(raw), override);
    expect(ran).toBe(cases.length + EXTRA_POSITIONS.length);
    expect(breakEvenKept).toBeGreaterThan(0);
    expect(breakEvenDropped).toBeGreaterThan(0);
    const neverKept = [
      "shares/forgot-afford-limit",
      "shares/forgot-risk-limit",
      "price-risk/one-share-only",
      "price-risk/costs-in-1r",
      "net-target-profit/forgot-costs",
      "net-target-profit/forgot-sell-side",
      "break-even/forgot-sell-side",
      "break-even/costed-on-buy-price",
    ].filter((k) => (keptCounts.get(k) ?? 0) === 0);
    // Every id is kept at least once over the grid and the extras. The list names any that never is.
    expect(neverKept).toEqual([]);
  });

  it("keeps at least one break-even step for every Profile on the grid", () => {
    for (const profile of PROFILES) {
      const found = ALL_VALID_POSITIONS.filter((x) => x.profile === profile).some((p) => {
        const a = ready(rawFromPosition(p));
        return buildLearnPlan(a, TEMPLATES).steps.some((s) => s.id === "break-even");
      });
      expect(found, profile).toBe(true);
    }
  });

  it("builds the affordability-limited extra position as worked by hand", () => {
    // Risk 100,000 x 1% = 1,000; loss per share 0.5; riskShares 2,000;
    // affordableShares floor(100,000 / 100) = 1,000; shares 1,000.
    // forgot-afford-limit uses riskShares 2,000, which differs from the answer 1,000, so it is kept.
    // forgot-risk-limit uses affordableShares 1,000, equal to the answer, so it is dropped.
    const a = ready(EXTRA_POSITIONS[0]!.raw);
    const plan = buildLearnPlan(a, TEMPLATES);
    const step = plan.lesson.problems[0]!.steps.find((s) => s.id === "shares")!;
    expect(plan.steps.find((s) => s.id === "shares")!.answerText).toBe("1000");
    expect(step.misconceptions.map((m) => m.id)).toEqual(["forgot-afford-limit"]);
    const check = step.misconceptions[0]!;
    expect(check.wrongAnswer).toBe(2000);
    const out = checkAnswer(step, 2000, step.answer.unit);
    expect(out.kind === "wrong" && out.misconception !== null && out.misconception.id).toBe("forgot-afford-limit");
    expect(validateLesson(plan.lesson, catalogueFor(a, plan))).toEqual([]);
    const values = runValues(a);
    expect(values["risk-shares"]).toBe("2000");
    expect(values["afford-shares"]).toBe("1000");
  });
});