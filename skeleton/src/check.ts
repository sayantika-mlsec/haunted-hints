import { trimWs } from "./parse";
import type { StepConfig, Tolerance } from "./types";

export type CheckResult =
  | { kind: "correct" }
  | { kind: "rejected"; reason: "unit-missing" }
  | {
      kind: "wrong";
      reason: "incorrect-value" | "unit-mismatch";
      misconception: { id: string; nameKey: string; reasonKey: string } | null;
    };

/**
 * True when |given - expected| is within the tolerance (inclusive bound).
 * Works on unrounded doubles. A relative tolerance around 0 accepts only 0.
 */
export function withinTolerance(
  given: number,
  expected: number,
  tolerance: Tolerance,
): boolean {
  const diff = Math.abs(given - expected);
  if (tolerance.kind === "absolute") return diff <= tolerance.value;
  return diff <= tolerance.fraction * Math.abs(expected);
}

export function checkAnswer(
  step: StepConfig,
  value: number,
  unit: string | null,
): CheckResult {
  const configured = step.answer.unit;
  const submitted = unit === null ? "" : trimWs(unit);

  if (configured !== null && submitted.length === 0) {
    return { kind: "rejected", reason: "unit-missing" };
  }

  // Exact, case-sensitive comparison. No normalisation, no conversion.
  const unitOk = configured === null ? submitted.length === 0 : submitted === configured;
  if (!unitOk) {
    return { kind: "wrong", reason: "unit-mismatch", misconception: null };
  }

  if (withinTolerance(value, step.answer.value, step.tolerance)) {
    return { kind: "correct" };
  }

  for (const m of step.misconceptions) {
    if (withinTolerance(value, m.wrongAnswer, step.tolerance)) {
      return {
        kind: "wrong",
        reason: "incorrect-value",
        misconception: { id: m.id, nameKey: m.nameKey, reasonKey: m.reasonKey },
      };
    }
  }
  return { kind: "wrong", reason: "incorrect-value", misconception: null };
}
