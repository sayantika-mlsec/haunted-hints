import { DEMO_BUDGET } from "skeleton";
import type { LessonConfig } from "skeleton";
import { SCOPE_NOTE_KEY } from "../keys";

// Key names only. The texts come from the catalogues.
export const MINIMAL_KEYS = {
  predict: "trade.minimal.predict",
  observe: "trade.minimal.observe",
  explain: "trade.minimal.explain",
  prompt: "trade.minimal.prompt",
  hint1: "trade.minimal.hint1",
  hint2: "trade.minimal.hint2",
  hint3: "trade.minimal.hint3",
  solution: "trade.minimal.solution",
} as const;

/** A one-step lesson used when no position-based lesson exists. */
export function buildMinimalLesson(): LessonConfig {
  return {
    id: "minimal",
    predict: { keys: [MINIMAL_KEYS.predict] },
    observe: { keys: [MINIMAL_KEYS.observe] },
    explain: { keys: [MINIMAL_KEYS.explain] },
    problems: [
      {
        id: "minimal",
        problemType: "minimal",
        givens: [],
        assumptionKeys: [SCOPE_NOTE_KEY],
        budget: DEMO_BUDGET,
        steps: [
          {
            id: "minimal-step",
            promptKey: MINIMAL_KEYS.prompt,
            answer: { value: 1, unit: null },
            tolerance: { kind: "absolute", value: 0 },
            hint1Key: MINIMAL_KEYS.hint1,
            hint2Key: MINIMAL_KEYS.hint2,
            hint3Key: MINIMAL_KEYS.hint3,
            misconceptions: [],
            solutionKey: MINIMAL_KEYS.solution,
          },
        ],
      },
    ],
  };
}
