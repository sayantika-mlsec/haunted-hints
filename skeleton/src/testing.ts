import { update } from "./update";
import type { LessonConfig, ProblemConfig, State } from "./types";

/**
 * Submits each check's wrongAnswer (with the Step's unit) to an engine state
 * positioned at that Step. Throws a plain Error on the first check whose id is
 * not the one matched. No test-framework import.
 */
export function assertMisconceptionsMatch(problem: ProblemConfig): void {
  const lesson: LessonConfig = {
    id: "misconception-check",
    predict: { keys: [] },
    observe: { keys: [] },
    explain: { keys: [] },
    problems: [problem],
  };
  problem.steps.forEach((step, stepIndex) => {
    for (const check of step.misconceptions) {
      const state: State = {
        language: "en",
        phase: "practise",
        problemId: problem.id,
        stepId: step.id,
        stepIndex,
        hintLevel: 0,
        budgetRemaining: problem.budget,
        budget: problem.budget,
        answerState: "pending",
        feedback: null,
        stepStatus: problem.steps.map(() => "unresolved" as const),
      };
      const out = update(
        state,
        { type: "submit", text: String(check.wrongAnswer), unit: step.answer.unit },
        lesson,
      );
      const answer = out.result.ok ? out.result.answer : undefined;
      const matched =
        answer !== undefined && answer.kind === "wrong" && answer.misconception !== null
          ? answer.misconception.id
          : null;
      if (matched !== check.id) {
        throw new Error(
          `Step "${step.id}": expected misconception "${check.id}", matched ${
            matched === null ? "none" : `"${matched}"`
          }`,
        );
      }
    }
  });
}
