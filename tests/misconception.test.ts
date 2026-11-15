import { describe, expect, test } from "vitest";
import { assertMisconceptionsMatch } from "skeleton";
import type { ProblemConfig } from "skeleton";
import { makeLesson } from "./fixtures/arithmetic";

function fixtureProblem(): ProblemConfig {
  return makeLesson().problems[0];
}

describe("assertMisconceptionsMatch (R10.9)", () => {
  test("passes on the fixture Problem", () => {
    // s1: wrongAnswer 100 with unit kg -> not within 7777.25 +/- 0.5 -> first match s1-m1. OK.
    // s1: wrongAnswer 200 with unit kg -> only s1-m2 matches 200. OK.
    // s2, s3: no checks. Nothing to submit.
    expect(() => assertMisconceptionsMatch(fixtureProblem())).not.toThrow();
  });

  test("fails when a check is shadowed by an earlier check", () => {
    // Input: s1-m2 given wrongAnswer 100, the same as s1-m1 listed before it.
    // Step s1, check s1-m1: submit 100 -> matches s1-m1. OK.
    // Step s1, check s1-m2: submit 100 -> first match is s1-m1, not s1-m2. Throws.
    const problem = fixtureProblem();
    problem.steps[0].misconceptions[1].wrongAnswer = 100;
    expect(() => assertMisconceptionsMatch(problem)).toThrowError(
      /Step "s1".*expected misconception "s1-m2".*matched "s1-m1"/,
    );
  });

  test("fails when no check matches", () => {
    // Input: s1-m1 given wrongAnswer 7777.25, the correct answer.
    // Step s1, check s1-m1: submit 7777.25 kg -> correct, no misconception. Throws "none".
    const problem = fixtureProblem();
    problem.steps[0].misconceptions[0].wrongAnswer = 7777.25;
    expect(() => assertMisconceptionsMatch(problem)).toThrowError(
      /Step "s1".*expected misconception "s1-m1".*matched none/,
    );
  });
});
