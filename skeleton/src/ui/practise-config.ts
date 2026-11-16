import type { AnswerState, LessonConfig, ProblemConfig, State, StepConfig } from "../index";

// Pure helpers for the Practise panel. No React.

export interface PractiseState extends State {
  problemId: string;
  stepId: string;
  stepIndex: number;
  hintLevel: number;
  budgetRemaining: number;
  budget: number;
  answerState: AnswerState;
}

// Narrows a State to one with every Practise field set.
// Throws an Error naming the first null field. When expectedStepCount is given,
// also throws if stepStatus.length differs from it.
export function readPractise(state: State, expectedStepCount?: number): PractiseState {
  const fields = [
    "problemId",
    "stepId",
    "stepIndex",
    "hintLevel",
    "budgetRemaining",
    "budget",
    "answerState",
  ] as const;
  for (const field of fields) {
    if (state[field] === null) {
      throw new Error(`Practise state field "${field}" is null`);
    }
  }
  if (expectedStepCount !== undefined && state.stepStatus.length !== expectedStepCount) {
    throw new Error(
      `stepStatus length ${state.stepStatus.length} does not match step count ${expectedStepCount}`,
    );
  }
  return state as PractiseState;
}

export function findProblem(lesson: LessonConfig, id: string): ProblemConfig {
  const found = lesson.problems.find((p) => p.id === id);
  if (found === undefined) throw new Error(`Problem "${id}" not found in lesson "${lesson.id}"`);
  return found;
}

export function findStep(problem: ProblemConfig, id: string): StepConfig {
  const found = problem.steps.find((s) => s.id === id);
  if (found === undefined) throw new Error(`Step "${id}" not found in problem "${problem.id}"`);
  return found;
}

// Distinct non-null units of every Step answer and Given_Value.
// Default sort: no locale, no comparator.
export function unitOptions(problem: ProblemConfig): string[] {
  const units = new Set<string>();
  const add = (unit: string | null): void => {
    if (unit !== null) units.add(unit);
  };
  for (const step of problem.steps) add(step.answer.unit);
  for (const given of problem.givens) add(given.unit);
  return [...units].sort();
}
