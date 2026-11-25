import type { Phase } from "skeleton";

export const STEP_PHASES = ["predict", "observe", "explain", "practise"] as const;
export type StepPhase = (typeof STEP_PHASES)[number];
export type StepStatus = "done" | "current" | "upcoming";

/**
 * Status of one progress step, read from the engine phase only.
 * A step before the current phase is done. In the completed phase all four are done.
 */
export function stepStatus(step: StepPhase, phase: Phase): StepStatus {
  if (phase === "completed") return "done";
  const stepIndex = STEP_PHASES.indexOf(step);
  const phaseIndex = STEP_PHASES.indexOf(phase);
  if (stepIndex < phaseIndex) return "done";
  return stepIndex === phaseIndex ? "current" : "upcoming";
}

export interface ProblemCounter {
  current: number;
  total: number;
}

/**
 * "Problem X of Y". X is the index of the problem in the lesson plus 1, Y is the
 * number of problems. It is null when no problem is active or the id is not found.
 */
export function problemCounter(
  problemId: string | null,
  problems: ReadonlyArray<{ readonly id: string }>,
): ProblemCounter | null {
  if (problemId === null) return null;
  const index = problems.findIndex((p) => p.id === problemId);
  if (index < 0) return null;
  return { current: index + 1, total: problems.length };
}
