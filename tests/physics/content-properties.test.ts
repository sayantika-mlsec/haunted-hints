import { describe, expect, it } from "vitest";
import { displayNumber, parseAnswer, translate, update, withinTolerance } from "skeleton";
import type { Language, LessonConfig, ProblemConfig, State, StepConfig } from "skeleton";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { EXPLORE_L1, EXPLORE_L2 } from "../../apps/physics/problems/explore-data";

const LANGUAGES: Language[] = ["en", "bn"];
const LESSONS: LessonConfig[] = [PHYSICS_CONTENT.lessons.l1, PHYSICS_CONTENT.lessons.l2];
const EXPLORES = [EXPLORE_L1, EXPLORE_L2];

interface StepCase {
  lesson: LessonConfig;
  problem: ProblemConfig;
  step: StepConfig;
  index: number;
}

const STEP_CASES: StepCase[] = LESSONS.flatMap((lesson) =>
  lesson.problems.flatMap((problem) =>
    problem.steps.map((step, index) => ({ lesson, problem, step, index })),
  ),
);

// The engine at the given Step: practise, hint level 0, full budget, pending.
function stateAt(c: StepCase, language: Language): State {
  return {
    language,
    phase: "practise",
    problemId: c.problem.id,
    stepId: c.step.id,
    stepIndex: c.index,
    hintLevel: 0,
    budgetRemaining: c.problem.budget,
    budget: c.problem.budget,
    answerState: "pending",
    feedback: null,
    stepStatus: c.problem.steps.map(() => "unresolved" as const),
  };
}

const BENGALI_DIGITS = "\u09E6\u09E7\u09E8\u09E9\u09EA\u09EB\u09EC\u09ED\u09EE\u09EF";

function allBengali(text: string): string {
  return text.replace(/[0-9]/g, (d) => BENGALI_DIGITS.charAt(d.charCodeAt(0) - 48));
}

// Digits alternate Western, Bengali, Western, ... by digit position.
function alternating(text: string): string {
  let position = 0;
  return text.replace(/[0-9]/g, (d) => {
    const bengali = position % 2 === 1;
    position += 1;
    return bengali ? BENGALI_DIGITS.charAt(d.charCodeAt(0) - 48) : d;
  });
}

describe("content properties", () => {
  it(
    "Feature: physics-app, Property 9: Decimals are valid and show each answer to its tolerance",
    { timeout: 120_000 },
    () => {
      // Hand-worked example: step power-1-s3 has answer 1.5 and is shown with 1 decimal.
      //   displayNumber(1.5, 1) = "1.5", read back 1.5, |1.5 - 1.5| = 0 <= tolerance.
      // A step with answer 0.5 shown with 0 decimals would give "1" (half away from zero),
      //   |1 - 0.5| = 0.5, which is only valid if the tolerance is at least 0.5.
      const { decimalsFor } = PHYSICS_CONTENT;
      let checked = 0;

      const checkId = (id: string, value: number): void => {
        const decimals = decimalsFor(id);
        expect(Number.isInteger(decimals)).toBe(true);
        expect(decimals).toBeGreaterThanOrEqual(0);
        expect(decimals).toBeLessThanOrEqual(20);
        expect(() => displayNumber(value, decimals)).not.toThrow();
        checked += 1;
      };

      for (const c of STEP_CASES) {
        for (const g of c.problem.givens) checkId(g.id, g.value);
        checkId(c.step.id, c.step.answer.value);
        const text = displayNumber(c.step.answer.value, decimalsFor(c.step.id));
        const read = parseAnswer(text);
        expect(read.ok).toBe(true);
        if (read.ok) {
          expect(withinTolerance(read.value, c.step.answer.value, c.step.tolerance)).toBe(true);
        }
      }
      for (const explore of EXPLORES) {
        for (const q of explore.quantities) checkId(q.id, q.value);
        // Outputs hold no value in the data; a sample value checks the id and the call.
        for (const o of explore.outputs) checkId(o.id, 1.2345);
      }
      expect(checked).toBeGreaterThan(0);
    },
  );

  it(
    "Feature: physics-app, Property 10: Bengali digits give the same outcome as Western digits",
    { timeout: 120_000 },
    () => {
      // Hand-worked example: answer 1.5 gives "1.5" (Western), "১.৫" (all Bengali)
      // and "1.৫" (alternating: digit 0 stays Western, digit 1 becomes Bengali).
      // All three read as 1.5, so update gives the same CommandResult and state.
      let checked = 0;
      for (const c of STEP_CASES) {
        const western = String(c.step.answer.value);
        const texts = [western, allBengali(western), alternating(western)];
        const outcomes = texts.map((text) =>
          update(
            stateAt(c, "en"),
            { type: "submit", text, unit: c.step.answer.unit },
            c.lesson,
          ),
        );
        const base = outcomes[0] as (typeof outcomes)[number];
        expect(base.result).toEqual({ ok: true, answer: { kind: "correct" } });
        for (const other of outcomes.slice(1)) {
          expect(other.result).toEqual(base.result);
          expect(other.state).toEqual(base.state);
        }
        checked += 1;
      }
      expect(checked).toBeGreaterThan(0);
    },
  );

  it(
    "Feature: physics-app, Property 11: Each misconception check shows its own name and reason, and costs one try",
    { timeout: 120_000 },
    () => {
      // Hand-worked example: ohm-1-s1 (9 V, 1.5 A) with the check that multiplies V by I
      // gives 9 × 1.5 = 13.5. Submitting 13.5 with unit Ω is wrong, matches that check,
      // shows its nameKey and reasonKey, and budget goes from 5 to 4.
      let checked = 0;
      for (const language of LANGUAGES) {
        for (const c of STEP_CASES) {
          for (const check of c.step.misconceptions) {
            const before = stateAt(c, language);
            const out = update(
              before,
              { type: "submit", text: String(check.wrongAnswer), unit: c.step.answer.unit },
              c.lesson,
            );
            expect(out.result.ok).toBe(true);
            const answer = out.result.ok ? out.result.answer : undefined;
            expect(answer?.kind).toBe("wrong");
            if (answer?.kind === "wrong") {
              expect(answer.misconception?.id).toBe(check.id);
            }
            expect(out.state.feedback?.misconception).toEqual({
              nameKey: check.nameKey,
              reasonKey: check.reasonKey,
            });
            expect(translate(PHYSICS_CONTENT.catalogues, check.nameKey, language).length).toBeGreaterThan(0);
            expect(translate(PHYSICS_CONTENT.catalogues, check.reasonKey, language).length).toBeGreaterThan(0);
            expect(out.state.budgetRemaining).toBe((before.budgetRemaining as number) - 1);
            checked += 1;
          }
        }
      }
      expect(checked).toBeGreaterThan(0);
    },
  );
});
