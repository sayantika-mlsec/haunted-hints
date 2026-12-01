// The learning problem for one ready position. Key names and numbers only.
// The texts come from the catalogues and from the run-time entries.
import { DEMO_BUDGET, displayNumber, withinTolerance } from "skeleton";
import type { Catalogues, GivenValue, LessonConfig, MisconceptionCheck, StepConfig, Tolerance } from "skeleton";
import { handBreakEven } from "../break-even";
import { calculateCosts } from "../costs";
import { ASSUMPTION_APPLIES, CURRENCY_SYMBOL } from "../currency";
import { SCOPE_NOTE_KEY } from "../keys";
import { computeShares } from "../shares";
import {
  LEARN_PHASE_KEYS,
  givenKey,
  hintKey,
  miscNameKey,
  promptKey,
  runKey,
  type StepId,
} from "./keys";
import { buildRunEntries, type ReadyAnalysis } from "./run-entries";

const SHARE_DECIMALS = 0;
const MONEY_DECIMALS = 2;
// Half a cent. A learner who types the two-decimal value of an unrounded answer stays inside it.
const MONEY_TOLERANCE = 0.005;
const SHARES_TOLERANCE = 0;
// The sell rate is stored as a fraction. It is shown as a percent with the same decimals as the run text.
const RATE_DECIMALS = 6;
const PERCENT_SCALE = 100;
const PERCENT_UNIT = "%";
// The longest answer text the engine takes. It mirrors MAX_LENGTH in skeleton/src/parse.ts, which
// limits the trimmed text of a typed answer. That constant is not exported, so the value is repeated here.
const MAX_ANSWER_TEXT_LENGTH = 64;

const PROBLEM_ID = "trade-position";
const PROBLEM_TYPE = "trade-costs";
const LESSON_ID = "trade-learn";

export interface PlannedStep {
  readonly id: StepId;
  readonly answer: number;
  readonly unit: string | null;
  readonly decimals: number;
  readonly answerText: string; // displayNumber(answer, decimals)
}

// A given that belongs to one step only. The decimals are the ones the formatter takes.
export interface PlannedGiven {
  readonly id: string;
  readonly labelKey: string;
  readonly value: number;
  readonly unit: string | null;
  readonly decimals: number;
}
export interface LearnPlan {
  readonly lesson: LessonConfig; // one problem, budget DEMO_BUDGET
  readonly runEntries: Catalogues; // filled run-time entries, en and bn
  readonly steps: readonly PlannedStep[];
  readonly decimalsFor: (id: string) => number;
  readonly currency: string; // the symbol of the market, shown before money numbers
  readonly stepGivens: Readonly<Partial<Record<StepId, readonly PlannedGiven[]>>>; // the extra givens of one step
}

interface Candidate {
  readonly id: string;
  readonly wrongAnswer: number | null; // null when the value is not available
}

function decimalsFor(id: string): number {
  return id === "shares" ? SHARE_DECIMALS : MONEY_DECIMALS;
}

/** A number the answer box can take back: finite, with a short plain text. */
function holdable(x: number): boolean {
  return x - x === 0 && String(x).length <= MAX_ANSWER_TEXT_LENGTH;
}

/**
 * Keeps a candidate only when it can be held as a number, is outside the
 * tolerance of the correct answer, and is outside the tolerance of every
 * earlier kept check.
 */
function keepChecks(
  step: StepId,
  correct: number,
  tolerance: Tolerance,
  candidates: readonly Candidate[],
): MisconceptionCheck[] {
  const kept: MisconceptionCheck[] = [];
  for (const c of candidates) {
    const wrong = c.wrongAnswer;
    if (wrong === null || !holdable(wrong)) continue;
    if (withinTolerance(wrong, correct, tolerance)) continue;
    if (kept.some((k) => withinTolerance(wrong, k.wrongAnswer, tolerance))) continue;
    kept.push({
      id: c.id,
      wrongAnswer: wrong,
      nameKey: miscNameKey(step, c.id),
      reasonKey: runKey(step, `misc.${c.id}.reason`),
    });
  }
  return kept;
}

function stepConfig(
  step: StepId,
  answer: number,
  unit: string | null,
  tolerance: Tolerance,
  misconceptions: MisconceptionCheck[],
): StepConfig {
  return {
    id: step,
    promptKey: promptKey(step),
    answer: { value: answer, unit },
    tolerance,
    hint1Key: hintKey(step, 1),
    hint2Key: hintKey(step, 2),
    hint3Key: runKey(step, "hint3"),
    misconceptions,
    solutionKey: runKey(step, "solution"),
  };
}

export function buildLearnPlan(analysis: ReadyAnalysis, templates: Catalogues): LearnPlan {
  const { trade, position, breakEven } = analysis;
  const currency = CURRENCY_SYMBOL[trade.profile];
  const shares = position.shares;
  const money: Tolerance = { kind: "absolute", value: MONEY_TOLERANCE };
  const exact: Tolerance = { kind: "absolute", value: SHARES_TOLERANCE };

  const planned: PlannedStep[] = [];
  const configs: StepConfig[] = [];
  const add = (id: StepId, answer: number, unit: string | null, tolerance: Tolerance, candidates: readonly Candidate[]): void => {
    const decimals = decimalsFor(id);
    planned.push({ id, answer, unit, decimals, answerText: displayNumber(answer, decimals) });
    configs.push(stepConfig(id, answer, unit, tolerance, keepChecks(id, answer, tolerance, candidates)));
  };

  // Step 1: shares, only when the learner has not set the share count.
  if (trade.sharesOverride === null) {
    const limits = computeShares(trade);
    const riskShares = limits.ok ? limits.riskShares : null;
    const affordableShares = limits.ok ? limits.affordableShares : null;
    add("shares", shares, null, exact, [
      { id: "forgot-afford-limit", wrongAnswer: riskShares },
      { id: "forgot-risk-limit", wrongAnswer: affordableShares },
    ]);
  }

  // Step 2: price risk (1R).
  add("price-risk", position.priceRisk, currency, money, [
    { id: "one-share-only", wrongAnswer: trade.buyPrice - trade.stop },
    { id: "costs-in-1r", wrongAnswer: position.priceRisk + position.atStop.roundTripTotal },
  ]);

  // Step 3: net profit at the target.
  add("net-target-profit", position.netTargetProfit, currency, money, [
    { id: "forgot-costs", wrongAnswer: position.grossTargetProfit },
    { id: "forgot-sell-side", wrongAnswer: position.grossTargetProfit - position.atTarget.buySideTotal },
  ]);

  // Step 4: break-even price, only when the hand formula reaches the searched price.
  if (breakEven.status === "found") {
    const hand = handBreakEven(
      { profile: trade.profile, settings: trade.settings, shares, buyPrice: trade.buyPrice },
      position,
    );
    if (hand !== null && withinTolerance(hand, breakEven.price, money)) {
      const flat = calculateCosts(trade.profile, trade.settings, shares, trade.buyPrice, trade.buyPrice);
      add("break-even", breakEven.price, currency, money, [
        { id: "forgot-sell-side", wrongAnswer: trade.buyPrice + position.atTarget.buySideTotal / shares },
        {
          id: "costed-on-buy-price",
          wrongAnswer: flat.ok ? trade.buyPrice + flat.roundTripTotal / shares : null,
        },
      ]);
    }
  }

  const givens: GivenValue[] = [
    { id: "account", labelKey: givenKey("account"), value: trade.account, unit: currency },
    { id: "buy-price", labelKey: givenKey("buy-price"), value: trade.buyPrice, unit: currency },
    { id: "stop", labelKey: givenKey("stop"), value: trade.stop, unit: currency },
    { id: "target", labelKey: givenKey("target"), value: trade.target, unit: currency },
  ];
  if (trade.sharesOverride !== null) {
    givens.push({ id: "shares", labelKey: givenKey("shares"), value: shares, unit: null });
  }

  const stepGivens: Partial<Record<StepId, readonly PlannedGiven[]>> = {};
  if (trade.sharesOverride === null) {
    stepGivens.shares = [
      { id: "risk-per-trade", labelKey: givenKey("risk-per-trade"), value: trade.riskPercent, unit: PERCENT_UNIT, decimals: MONEY_DECIMALS },
    ];
  }
  stepGivens["net-target-profit"] = [
    { id: "cost-at-target", labelKey: givenKey("cost-at-target"), value: position.atTarget.roundTripTotal, unit: currency, decimals: MONEY_DECIMALS },
  ];
  stepGivens["break-even"] = [
    { id: "sell-rate", labelKey: givenKey("sell-rate"), value: position.sellRate * PERCENT_SCALE, unit: PERCENT_UNIT, decimals: RATE_DECIMALS },
    { id: "sell-flat-cost", labelKey: givenKey("sell-flat-cost"), value: position.sellFlat, unit: currency, decimals: MONEY_DECIMALS },
    { id: "buy-side-cost", labelKey: givenKey("buy-side-cost"), value: position.atTarget.buySideTotal, unit: currency, decimals: MONEY_DECIMALS },
  ];
  const lesson: LessonConfig = {
    id: LESSON_ID,
    predict: { keys: [LEARN_PHASE_KEYS.predict] },
    observe: { keys: [LEARN_PHASE_KEYS.observe] },
    explain: { keys: [LEARN_PHASE_KEYS.explain] },
    problems: [
      {
        id: PROBLEM_ID,
        problemType: PROBLEM_TYPE,
        givens,
        assumptionKeys: [SCOPE_NOTE_KEY, ...ASSUMPTION_APPLIES(trade.profile)],
        budget: DEMO_BUDGET,
        steps: configs,
      },
    ],
  };

  return { lesson, runEntries: buildRunEntries(analysis, templates), steps: planned, decimalsFor, currency, stepGivens };
}
