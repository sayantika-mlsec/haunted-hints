import { describe, expect, it } from "vitest";
import { checkAnswer, withinTolerance } from "skeleton";
import type { StepConfig, Tolerance, MisconceptionCheck } from "skeleton";

function step(
  value: number,
  unit: string | null,
  tolerance: Tolerance,
  misconceptions: MisconceptionCheck[] = [],
): StepConfig {
  return {
    id: "s",
    promptKey: "p",
    answer: { value, unit },
    tolerance,
    hint1Key: "h1",
    hint2Key: "h2",
    hint3Key: "h3",
    misconceptions,
    solutionKey: "sol",
  };
}

const abs = (value: number): Tolerance => ({ kind: "absolute", value });
const rel = (fraction: number): Tolerance => ({ kind: "relative", fraction });

describe("tolerance", () => {
  it("absolute: expected 4, bound 0.5, bounds inclusive", () => {
    // Inputs: expected 4, absolute 0.5 -> accepted range [3.5, 4.5].
    // 4.5: |4.5 - 4| = 0.5 <= 0.5 -> correct
    // 3.5: |3.5 - 4| = 0.5 <= 0.5 -> correct
    // 4.75: |4.75 - 4| = 0.75 > 0.5 -> wrong
    const s = step(4, null, abs(0.5));
    expect(checkAnswer(s, 4.5, null).kind).toBe("correct");
    expect(checkAnswer(s, 3.5, null).kind).toBe("correct");
    expect(checkAnswer(s, 4.75, null)).toEqual({
      kind: "wrong",
      reason: "incorrect-value",
      misconception: null,
    });
  });

  it("relative: expected 8, fraction 0.25", () => {
    // Inputs: expected 8, fraction 0.25.
    // bound = 0.25 * |8| = 2 -> accepted range [6, 10].
    // 10: |10 - 8| = 2 <= 2 -> correct
    // 6: |6 - 8| = 2 <= 2 -> correct
    // 10.5: |10.5 - 8| = 2.5 > 2 -> wrong
    const s = step(8, null, rel(0.25));
    expect(checkAnswer(s, 10, null).kind).toBe("correct");
    expect(checkAnswer(s, 6, null).kind).toBe("correct");
    expect(checkAnswer(s, 10.5, null).kind).toBe("wrong");
  });

  it("relative with expected 0 accepts only 0", () => {
    // Inputs: expected 0, fraction 0.25.
    // bound = 0.25 * |0| = 0.
    // 0: |0 - 0| = 0 <= 0 -> correct
    // 0.001: |0.001 - 0| = 0.001 > 0 -> wrong
    expect(withinTolerance(0, 0, rel(0.25))).toBe(true);
    expect(withinTolerance(0.001, 0, rel(0.25))).toBe(false);
  });

  it("uses unrounded values: 4.5004 vs 4 with +-0.5 is wrong", () => {
    // Inputs: given 4.5004, expected 4, absolute 0.5.
    // |4.5004 - 4| = 0.5004 > 0.5 -> incorrect-value.
    // Display-rounded 4.50 would give |4.50 - 4| = 0.5 <= 0.5 (pass), but
    // checking never rounds.
    const s = step(4, null, abs(0.5));
    expect(checkAnswer(s, 4.5004, null)).toEqual({
      kind: "wrong",
      reason: "incorrect-value",
      misconception: null,
    });
  });
});

describe("unit rules", () => {
  const s = step(10, "V", abs(0.5));

  it("rejects a missing unit when one is configured", () => {
    expect(checkAnswer(s, 10, null)).toEqual({ kind: "rejected", reason: "unit-missing" });
    expect(checkAnswer(s, 10, "")).toEqual({ kind: "rejected", reason: "unit-missing" });
    expect(checkAnswer(s, 10, " \t")).toEqual({ kind: "rejected", reason: "unit-missing" });
  });

  it("accepts the matching unit, trimming whitespace", () => {
    expect(checkAnswer(s, 10, "V").kind).toBe("correct");
    expect(checkAnswer(s, 10, " V ").kind).toBe("correct");
  });

  it("a different unit is a unit-mismatch wrong try", () => {
    expect(checkAnswer(s, 10, "A")).toEqual({
      kind: "wrong",
      reason: "unit-mismatch",
      misconception: null,
    });
  });

  it("is case-sensitive: V vs v", () => {
    const r = checkAnswer(s, 10, "v");
    expect(r).toMatchObject({ kind: "wrong", reason: "unit-mismatch" });
  });

  it("U+2126 (Ohm sign) and U+03A9 (Omega) differ", () => {
    const ohm = step(10, "\u03A9", abs(0.5));
    expect(checkAnswer(ohm, 10, "\u03A9").kind).toBe("correct");
    expect(checkAnswer(ohm, 10, "\u2126")).toMatchObject({
      kind: "wrong",
      reason: "unit-mismatch",
    });
  });

  it("null configured unit with a unit submitted is a unit-mismatch", () => {
    const n = step(10, null, abs(0.5));
    expect(checkAnswer(n, 10, "V")).toMatchObject({ kind: "wrong", reason: "unit-mismatch" });
    expect(checkAnswer(n, 10, null).kind).toBe("correct");
  });

  it("does no conversion: 0.01 kV is not 10 V", () => {
    const r = checkAnswer(s, 0.01, "kV");
    expect(r).toMatchObject({ kind: "wrong", reason: "unit-mismatch" });
    expect(checkAnswer(step(10, "mV", abs(0.5)), 10, "V")).toMatchObject({
      kind: "wrong",
      reason: "unit-mismatch",
    });
  });
});

describe("misconceptions", () => {
  const m1: MisconceptionCheck = { id: "m1", wrongAnswer: 20, nameKey: "n1", reasonKey: "r1" };
  const m2: MisconceptionCheck = { id: "m2", wrongAnswer: 20.4, nameKey: "n2", reasonKey: "r2" };
  const s = step(10, "V", abs(0.5), [m1, m2]);

  it("first matching misconception in config order wins", () => {
    // 20.2: |20.2 - 20| = 0.2 <= 0.5 matches m1; |20.2 - 20.4| = 0.2 matches m2 too.
    // m1 is first in config order -> m1.
    expect(checkAnswer(s, 20.2, "V")).toEqual({
      kind: "wrong",
      reason: "incorrect-value",
      misconception: { id: "m1", nameKey: "n1", reasonKey: "r1" },
    });
  });

  it("tolerance applies around wrongAnswer", () => {
    // 20.5: |20.5 - 20| = 0.5 <= 0.5 matches m1 (inclusive bound).
    // 20.9: |20.9 - 20| = 0.9 > 0.5 no m1; |20.9 - 20.4| = 0.5 <= 0.5 -> m2.
    // 21.0: |21 - 20.4| = 0.6 > 0.5 -> none.
    expect(checkAnswer(s, 20.5, "V")).toMatchObject({ misconception: { id: "m1" } });
    expect(checkAnswer(s, 20.9, "V")).toMatchObject({ misconception: { id: "m2" } });
    expect(checkAnswer(s, 21, "V")).toMatchObject({ misconception: null });
  });

  it("is skipped on unit-mismatch", () => {
    expect(checkAnswer(s, 20, "A")).toEqual({
      kind: "wrong",
      reason: "unit-mismatch",
      misconception: null,
    });
  });
});
