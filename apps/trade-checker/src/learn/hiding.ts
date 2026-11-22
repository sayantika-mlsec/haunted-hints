// Which answer texts the screen must hide while a learning problem runs.
import type { State } from "skeleton";
import type { PlannedStep } from "./plan";

const PRACTISE = "practise";
const COMPLETED = "completed";
const UNRESOLVED = "unresolved";

/**
 * The answer texts of the steps that are not resolved yet.
 * Before the practise phase every step is unresolved, and at completed none is.
 * In practise a step counts when its stepStatus entry is unresolved.
 */
export function hiddenTexts(
  steps: readonly PlannedStep[],
  state: Pick<State, "phase" | "stepStatus">,
): ReadonlySet<string> {
  const out = new Set<string>();
  if (state.phase === COMPLETED) return out;
  const inPractise = state.phase === PRACTISE;
  steps.forEach((step, i) => {
    if (!inPractise || state.stepStatus[i] === UNRESOLVED) out.add(step.answerText);
  });
  return out;
}
