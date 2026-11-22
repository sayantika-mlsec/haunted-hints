import { createLessonEngine } from "skeleton";
import type { Catalogues, Language, LessonConfig, LessonEngine } from "skeleton";
import type { Analysis } from "../src/analyse";
import { buildMinimalLesson } from "../src/learn/minimal";
import type { LearnPlan } from "../src/learn/plan";
import type { CheckedTrade } from "../src/trade-types";
import { STATIC_CATALOGUES } from "./catalogues";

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

/** For now every analysis gets the Minimal_Lesson engine. */
export function createSession(analysis: Analysis, language: Language): Session {
  const trade = analysis.kind === "invalid" ? null : analysis.trade;
  return minimalSession(learnKey(trade, trade === null ? null : trade.sharesOverride), language);
}
