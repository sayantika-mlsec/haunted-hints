import { createLessonEngine } from "skeleton";
import type { Catalogues, Language, LessonConfig, LessonEngine, State } from "skeleton";
import type { Analysis } from "../src/analyse";
import { buildMinimalLesson } from "../src/learn/minimal";
import { buildLearnPlan } from "../src/learn/plan";
import type { LearnPlan } from "../src/learn/plan";
import type { ReadyAnalysis } from "../src/learn/run-entries";
import type { CheckedTrade } from "../src/trade-types";
import { STATIC_CATALOGUES, mergeWithRun } from "./catalogues";

export interface Session {
  readonly key: string; // learnKey of the trade, or "none"
  readonly engine: LessonEngine;
  readonly lesson: LessonConfig;
  readonly plan: LearnPlan | null; // null when the Minimal_Lesson is active
  readonly catalogues: Catalogues; // merged static + run entries
}

/** The text of the fields that change the learning problem, or "none". */
export function learnKey(trade: CheckedTrade | null, sharesOverride: number | null): string {
  if (trade === null) return "none";
  return JSON.stringify({
    profile: trade.profile,
    account: trade.account,
    buyPrice: trade.buyPrice,
    stop: trade.stop,
    target: trade.target,
    settings: trade.settings,
    riskPercent: trade.riskPercent,
    sharesOverride,
  });
}

function minimalSession(key: string, language: Language): Session {
  const lesson = buildMinimalLesson();
  const result = createLessonEngine(lesson, STATIC_CATALOGUES, language);
  if (!result.ok) throw new Error(`Engine creation failed: ${result.code}`);
  return { key, engine: result.engine, lesson, plan: null, catalogues: STATIC_CATALOGUES };
}

/** The learnKey of an analysis. Invalid positions share the key "none". */
export function analysisKey(analysis: Analysis): string {
  const trade = analysis.kind === "invalid" ? null : analysis.trade;
  return learnKey(trade, trade === null ? null : trade.sharesOverride);
}

/** A problem has ended when the engine is completed or no practise step is unresolved. */
export function isEnded(state: Pick<State, "phase" | "stepStatus">): boolean {
  return state.phase === "completed" || (state.phase === "practise" && !state.stepStatus.includes("unresolved"));
}

/** Builds the learning session of a ready analysis. Any failure gives null. */
function learnSession(analysis: ReadyAnalysis, key: string, language: Language): Session | null {
  try {
    const plan = buildLearnPlan(analysis, STATIC_CATALOGUES);
    const merged = mergeWithRun(plan.runEntries);
    if (!merged.ok) return null;
    const created = createLessonEngine(plan.lesson, merged.catalogues, language);
    if (!created.ok) return null;
    return { key, engine: created.engine, lesson: plan.lesson, plan, catalogues: merged.catalogues };
  } catch {
    return null;
  }
}

/**
 * Builds the engine for an analysis. A ready analysis gets its learning problem.
 * Any other analysis, or any merge or engine error, gets the Minimal_Lesson.
 */
export function createSession(analysis: Analysis, language: Language): Session {
  const key = analysisKey(analysis);
  if (analysis.kind === "ready") {
    const session = learnSession(analysis, key, language);
    if (session !== null) return session;
  }
  return minimalSession(key, language);
}
