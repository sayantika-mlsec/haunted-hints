import { describe, expect, test } from "vitest";
import type { State } from "skeleton";
import {
  findProblem,
  findStep,
  readPractise,
  unitOptions,
} from "../skeleton/src/ui/practise-config";
import { makeLesson } from "./fixtures/arithmetic";
import { makeUnitLesson, makeUnitSequenceLesson, unitSequences } from "./fixtures/ui";

function unitProblem() {
  const problem = makeUnitLesson().problems[0];
  if (problem === undefined) throw new Error("fixture problem missing");
  return problem;
}

function practiseState(over: Partial<State> = {}): State {
  return {
    language: "en",
    phase: "practise",
    problemId: "p1",
    stepId: "s1",
    stepIndex: 0,
    hintLevel: 0,
    budgetRemaining: 5,
    budget: 5,
    answerState: "pending",
    feedback: null,
    stepStatus: ["unresolved", "unresolved", "unresolved"],
    ...over,
  };
}

describe("unitOptions", () => {
  test("is sorted by default sort, not first-appearance order", () => {
    // Step answers: s1 "\u03A9", s2 "m", s3 "kg". Givens: g1 "A", g2 "m".
    // First appearance: ["\u03A9", "m", "kg", "A"].
    // Default sort (UTF-16): A (0x41) < kg (0x6B) < m (0x6D) < \u03A9 (0x3A9).
    expect(unitOptions(unitProblem())).toEqual(["A", "kg", "m", "\u03A9"]);
  });

  test("the reversed Problem gives the same list", () => {
    const problem = unitProblem();
    const reversed = {
      ...problem,
      steps: [...problem.steps].reverse(),
      givens: [...problem.givens].reverse(),
    };
    expect(unitOptions(reversed)).toEqual(["A", "kg", "m", "\u03A9"]);
  });

  test("a null unit is never listed", () => {
    const options = unitOptions(makeLesson().problems[0]!);
    expect(options).not.toContain(null);
    expect(options.every((u) => typeof u === "string")).toBe(true);
  });

  test("keeps U+03A9 exactly and sorts it after m", () => {
    const options = unitOptions(unitProblem());
    expect(options).toContain("\u03A9");
    expect(options).not.toContain("\u2126");
    expect(options.indexOf("\u03A9")).toBeGreaterThan(options.indexOf("m"));
  });

  test("fixture p1 gives only kg", () => {
    // Step units: kg, null, kg. Givens: kg, null. Distinct non-null: ["kg"].
    expect(unitOptions(makeLesson().problems[0]!)).toEqual(["kg"]);
  });
});

describe("findProblem and findStep", () => {
  const lesson = makeLesson();

  test("find existing ids", () => {
    const problem = findProblem(lesson, "p1");
    expect(problem.id).toBe("p1");
    expect(findStep(problem, "s2").id).toBe("s2");
  });

  test("findProblem throws with the id", () => {
    expect(() => findProblem(lesson, "nope-p")).toThrow(/nope-p/);
  });

  test("findStep throws with the id", () => {
    expect(() => findStep(findProblem(lesson, "p1"), "nope-s")).toThrow(/nope-s/);
  });
});

describe("readPractise", () => {
  test("returns the state when every field is set", () => {
    const state = practiseState();
    expect(readPractise(state)).toBe(state);
    expect(readPractise(state, 3)).toBe(state);
  });

  test.each([
    "problemId",
    "stepId",
    "stepIndex",
    "hintLevel",
    "budgetRemaining",
    "budget",
    "answerState",
  ] as const)("throws naming null field %s", (field) => {
    expect(() => readPractise(practiseState({ [field]: null }))).toThrow(new RegExp(field));
  });

  test("throws when the step count differs", () => {
    // stepStatus has 3 entries, expected 2: the message names both numbers.
    const attempt = () => readPractise(practiseState(), 2);
    expect(attempt).toThrow(/stepStatus/);
    expect(attempt).toThrow(/\b3\b/);
    expect(attempt).toThrow(/\b2\b/);
  });
});

describe("Feature: shared-ui, Property 3: Unit options equal the config strings", () => {
  // Hand-worked count over the alphabet kg, m, s, Ω, null (5 symbols):
  //   Step answer sequences, length 1..3: 5 + 25 + 125 = 155.
  //   Given_Value sequences, length 0..3: 1 + 5 + 25 + 125 = 156.
  //   Problems: 155 × 156 = 24,180.
  // Example: answers [Ω, null], givens [m, Ω] -> non-null units Ω, m, Ω
  //   -> distinct {Ω, m} -> default sort (UTF-16, m 0x6D < Ω 0x3A9) -> ["m", "Ω"].
  test("every unit sequence gives the sorted distinct non-null units, also reversed", { timeout: 120_000 }, () => {
    const answerSeqs = unitSequences(1, 3);
    const givenSeqs = unitSequences(0, 3);
    expect(answerSeqs).toHaveLength(5 + 25 + 125);
    expect(givenSeqs).toHaveLength(1 + 5 + 25 + 125);

    const failures: string[] = [];
    let count = 0;
    for (const answers of answerSeqs) {
      for (const givens of givenSeqs) {
        count++;
        const forward = makeUnitSequenceLesson(answers, givens).problems[0]!;
        const reversed = makeUnitSequenceLesson(answers, givens, { reversed: true }).problems[0]!;
        const all = [...answers, ...givens].filter((u): u is string => u !== null);
        const reference = [...new Set(all)].sort();
        const label = JSON.stringify([answers, givens]);
        const got = unitOptions(forward);
        const gotReversed = unitOptions(reversed);
        if (JSON.stringify(got) !== JSON.stringify(reference)) failures.push(`${label}: ${JSON.stringify(got)}`);
        if (JSON.stringify(gotReversed) !== JSON.stringify(reference)) failures.push(`${label} reversed`);
        if (new Set(got).size !== got.length) failures.push(`${label}: duplicates`);
        if (got.some((u) => u === null || typeof u !== "string")) failures.push(`${label}: null or non-string`);
      }
    }
    expect(count).toBe(24_180);
    expect(failures.slice(0, 10)).toEqual([]);
  });
});
