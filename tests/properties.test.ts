import { describe, expect, it } from "vitest";
import { practiseStateAt, update } from "skeleton";
import type { Command, LessonConfig, State } from "skeleton";
import { makeLesson, walkSequences } from "./fixtures/arithmetic";

// Shared harness for the property tests (design: Correctness Properties).
// Each property test passes { timeout: 120_000 } as its third argument and is
// tagged "Feature: skeleton-engine, Property N: <title>".
export const PROPERTY_TIMEOUT = { timeout: 120_000 } as const;
export const MAX_DEPTH = 5;
export const BUDGETS = [3, 4, 5, 8] as const;

// Fixture answers: s1 7777.25 kg, s2 12 (no unit), s3 40 kg.
const CORRECT: Record<string, { text: string; unit: string | null }> = {
  s1: { text: "7777.25", unit: "kg" },
  s2: { text: "12", unit: null },
  s3: { text: "40", unit: "kg" },
};

// The eight-command alphabet. The correct answer and the wrong value depend on
// the current Step, so the alphabet is a function of the parent state.
export function alphabet(state: State): Command[] {
  const right = CORRECT[state.stepId ?? "s1"] ?? CORRECT.s1;
  return [
    { type: "submit", text: right.text, unit: right.unit }, // correct answer
    { type: "submit", text: "1", unit: right.unit }, // wrong value (far from every answer)
    { type: "submit", text: right.text, unit: "xx" }, // wrong unit
    { type: "submit", text: "abc", unit: right.unit }, // rejected text
    { type: "advance" },
    { type: "nextPhase" },
    { type: "setLanguage", language: "en" },
    { type: "setLanguage", language: "bn" },
  ];
}

export interface Fixture {
  budget: number;
  lesson: LessonConfig;
  start: State;
}

// One fixture per Budget. The walk starts in `practise` at the first Step.
export function fixtures(): Fixture[] {
  return BUDGETS.map((budget) => {
    const lesson = makeLesson({ budget });
    return { budget, lesson, start: practiseStateAt(lesson, "en") };
  });
}

describe("walkSequences harness", () => {
  it("visits 8 + 64 = 72 nodes at depth 2 with 8 commands", () => {
    // Depth 1: 8 commands from the start state          = 8 visits.
    // Depth 2: each of those 8 children takes 8 commands = 8 * 8 = 64 visits.
    // Total: 8 + 64 = 72.
    const lesson = makeLesson({ budget: 5 });
    const start = practiseStateAt(lesson, "en");
    expect(alphabet(start)).toHaveLength(8);
    let visits = 0;
    walkSequences(start, alphabet, 2, () => { visits += 1; }, lesson);
    expect(visits).toBe(72);
  });

  it("passes parent, command, child, events and path to visit", () => {
    // Depth 1 with the correct answer first: s1 correct -> answerState "correct",
    // one answer-correct event, path of length 1 holding that command.
    const lesson = makeLesson({ budget: 5 });
    const start = practiseStateAt(lesson, "en");
    let first = true;
    walkSequences(start, alphabet, 1, (parent, command, child, events, path) => {
      if (!first) return;
      first = false;
      expect(parent).toBe(start);
      expect(command).toEqual({ type: "submit", text: "7777.25", unit: "kg" });
      expect(child.answerState).toBe("correct");
      expect(events.map((e) => e.type)).toContain("answer-correct");
      expect(path).toEqual([command]);
    }, lesson);
    expect(first).toBe(false);
  });

  it("starts in practise at the first Step with the full Budget for each fixture", () => {
    for (const f of fixtures()) {
      expect(f.start.phase).toBe("practise");
      expect(f.start.stepId).toBe("s1");
      expect(f.start.budgetRemaining).toBe(f.budget);
    }
  });
});

describe("properties", () => {
  it("Feature: skeleton-engine, Property 1: Budget is bounded and never rises within a Problem", PROPERTY_TIMEOUT, () => {
    // Hand-worked (Budget 3, start budgetRemaining 3):
    //   wrong value: answer-wrong event -> 3 - 1 = 2
    //   wrong value again               -> 2 - 1 = 1
    //   correct answer / rejected text / advance / setLanguage -> unchanged
    // Every node is compared with its parent only when problemId is the same.
    // **Validates: Requirements 9.1, 9.2, 9.3, 9.10, 9.11**
    let compared = 0;
    for (const f of fixtures()) {
      walkSequences(f.start, alphabet, MAX_DEPTH, (parent, command, child, events) => {
        if (parent.problemId !== child.problemId) return;
        const before = parent.budgetRemaining;
        const after = child.budgetRemaining;
        if (before === null || after === null) return;
        compared += 1;
        const wrongs = events.filter((e) => e.type === "answer-wrong").length;
        const ctx = `budget ${f.budget}, command ${JSON.stringify(command)}`;
        expect(after, `never rises: ${ctx}`).toBeLessThanOrEqual(before);
        expect(after, `lower bound: ${ctx}`).toBeGreaterThanOrEqual(0);
        expect(after, `upper bound: ${ctx}`).toBeLessThanOrEqual(f.budget);
        expect(wrongs, `at most one Wrong_Try per command: ${ctx}`).toBeLessThanOrEqual(1);
        expect(before - after, `drop equals Wrong_Try count: ${ctx}`).toBe(wrongs);
      }, f.lesson);
    }
    expect(compared).toBeGreaterThan(0);
  });

  it("Feature: skeleton-engine, Property 2: Hint level only rises within a Step and resets on advance", PROPERTY_TIMEOUT, () => {
    // Hand-worked (Budget 5, Step s1, hintLevel 0):
    //   wrong value -> answer-wrong + hint-shown, level 0 -> 1 (rises by 1)
    //   wrong value -> level 1 -> 2; wrong value -> level 2 -> 3
    //   correct answer / rejected text / setLanguage -> level unchanged
    //   a 4th wrong try reveals the Step; the level stays at 3 (cap, never 4)
    //   advance to s2 -> new Step, so its first state has hintLevel 0
    // Same Step = same problemId and stepId; then 0 <= delta <= 1 and
    // delta = 1 exactly when a hint-shown event was emitted.
    let sameStep = 0;
    let advanced = 0;
    for (const f of fixtures()) {
      walkSequences(f.start, alphabet, MAX_DEPTH, (parent, command, child, events) => {
        const ctx = `budget ${f.budget}, command ${JSON.stringify(command)}`;
        const before = parent.hintLevel;
        const after = child.hintLevel;
        if (after !== null) {
          expect(after, `never exceeds 3: ${ctx}`).toBeLessThanOrEqual(3);
          expect(after, `never negative: ${ctx}`).toBeGreaterThanOrEqual(0);
        }
        const isSameStep =
          parent.problemId === child.problemId && parent.stepId === child.stepId;
        if (isSameStep) {
          if (before === null || after === null) return;
          sameStep += 1;
          const hints = events.filter((e) => e.type === "hint-shown").length;
          expect(after, `never falls: ${ctx}`).toBeGreaterThanOrEqual(before);
          expect(after - before, `rises by at most 1: ${ctx}`).toBeLessThanOrEqual(1);
          expect(after - before, `rise equals hint-shown count: ${ctx}`).toBe(hints);
        } else if (command.type === "advance" && child.stepId !== null && after !== null) {
          advanced += 1;
          expect(after, `first state of a new Step is 0: ${ctx}`).toBe(0);
        }
      }, f.lesson);
    }
    expect(sameStep).toBeGreaterThan(0);
    expect(advanced).toBeGreaterThan(0);
  });

  it("Feature: skeleton-engine, Property 3: Rejected input and errors change no counters", PROPERTY_TIMEOUT, () => {
    // Hand-worked (Budget 5, Step s1, budgetRemaining 5, hintLevel 0, answerState "unresolved"):
    //   submit "abc" -> parse fails, answer.kind "rejected" (not-a-number).
    //     Only `feedback` changes: budgetRemaining 5 -> 5, hintLevel 0 -> 0,
    //     answerState unchanged, events [] (a rejected input is not a Wrong_Try).
    //   nextPhase in practise -> ok:false "wrong-phase": the SAME state object
    //     comes back (toBe, not just deep-equal) and events [].
    //   submit after the Step is correct -> ok:false "step-resolved": same object, no events.
    // Both checks run at every node of every sequence.
    let errors = 0;
    let rejected = 0;
    for (const f of fixtures()) {
      walkSequences(f.start, alphabet, MAX_DEPTH, (parent, command, child, events, _path, result) => {
        const ctx = `budget ${f.budget}, command ${JSON.stringify(command)}`;
        if (!result.ok) {
          errors += 1;
          expect(child, `error returns the same state object: ${ctx}`).toBe(parent);
          expect(events, `error emits no event: ${ctx}`).toEqual([]);
        }
        if (result.ok && result.answer?.kind === "rejected") {
          rejected += 1;
          expect(child.budgetRemaining, `rejected keeps budget: ${ctx}`).toBe(parent.budgetRemaining);
          expect(child.hintLevel, `rejected keeps hint level: ${ctx}`).toBe(parent.hintLevel);
          expect(child.answerState, `rejected keeps answerState: ${ctx}`).toBe(parent.answerState);
          expect(events, `rejected emits no event: ${ctx}`).toEqual([]);
        }
      }, f.lesson);
    }
    expect(errors).toBeGreaterThan(0);
    expect(rejected).toBeGreaterThan(0);
  });

  it("Feature: skeleton-engine, Property 4: update is pure", PROPERTY_TIMEOUT, () => {
    // Hand-worked (Budget 5, start state S0, command C = wrong value "1" kg):
    //   before = JSON.stringify(S0), cfgBefore = JSON.stringify(config) (once per fixture)
    //   out1 = update(S0, C, config)  -> budget 5 -> 4, hint 0 -> 1, events [answer-wrong, hint-shown]
    //   out2 = update(S0, C, config)  -> the same values, so JSON.stringify(out1) === JSON.stringify(out2)
    //   JSON.stringify(S0) still equals `before` (no field was changed in place; budget is still 5)
    //   JSON.stringify(config) still equals `cfgBefore`
    // The same three string comparisons run at every node of every sequence.
    // Mismatches are counted per fixture and asserted to be 0 once per fixture.
    // **Validates: Requirements 2.12, 12.3, 12.4**
    let checked = 0;
    for (const f of fixtures()) {
      const configBefore = JSON.stringify(f.lesson);
      let mismatches = 0;
      let firstMismatch = "";
      walkSequences(f.start, alphabet, MAX_DEPTH, (parent, command) => {
        const stateBefore = JSON.stringify(parent);
        const first = update(parent, command, f.lesson);
        const second = update(parent, command, f.lesson);
        checked += 1;
        const bad =
          JSON.stringify(parent) !== stateBefore ||
          JSON.stringify(f.lesson) !== configBefore ||
          JSON.stringify(first) !== JSON.stringify(second);
        if (bad) {
          mismatches += 1;
          if (firstMismatch === "") {
            firstMismatch = `command ${JSON.stringify(command)}`;
          }
        }
      }, f.lesson);
      expect(mismatches, `budget ${f.budget}, first mismatch: ${firstMismatch}`).toBe(0);
    }
    expect(checked).toBeGreaterThan(0);
  });
});
