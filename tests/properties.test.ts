import { describe, expect, it } from "vitest";
import { practiseStateAt } from "skeleton";
import type { Command, LessonConfig, State } from "skeleton";
import { makeLesson, walkSequences } from "./fixtures/arithmetic";

// Shared harness for the property tests (design: Correctness Properties).
// Each property test passes { timeout: 120_000 } as its third argument and is
// tagged "Feature: skeleton-engine, Property N: <title>".
export const PROPERTY_TIMEOUT = { timeout: 120_000 } as const;
export const MAX_DEPTH = 6;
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
});
