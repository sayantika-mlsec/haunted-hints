import { ENGINE_MESSAGE_KEYS, update } from "skeleton";
import type {
  Catalogue,
  Catalogues,
  Command,
  CommandResult,
  EngineEvent,
  LessonConfig,
  ProblemConfig,
  State,
  StepConfig,
} from "skeleton";

// Neutral arithmetic content only. Step 1 answer is the distinctive 7777.25.
// Tolerance is absolute 0.5, so every wrongAnswer below is far outside
// [7776.75, 7777.75] (and outside the tolerance of the other Steps).

export function makeSteps(): StepConfig[] {
  return [
    {
      id: "s1",
      promptKey: "fx.s1.prompt",
      answer: { value: 7777.25, unit: "kg" },
      tolerance: { kind: "absolute", value: 0.5 },
      hint1Key: "fx.s1.hint1",
      hint2Key: "fx.s1.hint2",
      hint3Key: "fx.s1.hint3",
      misconceptions: [
        {
          id: "s1-m1",
          wrongAnswer: 100,
          nameKey: "fx.s1.m1.name",
          reasonKey: "fx.s1.m1.reason",
        },
        {
          id: "s1-m2",
          wrongAnswer: 200,
          nameKey: "fx.s1.m2.name",
          reasonKey: "fx.s1.m2.reason",
        },
      ],
      solutionKey: "fx.s1.solution",
    },
    {
      id: "s2",
      promptKey: "fx.s2.prompt",
      answer: { value: 12, unit: null },
      tolerance: { kind: "absolute", value: 0.5 },
      hint1Key: "fx.s2.hint1",
      hint2Key: "fx.s2.hint2",
      hint3Key: "fx.s2.hint3",
      misconceptions: [],
      solutionKey: "fx.s2.solution",
    },
    {
      id: "s3",
      promptKey: "fx.s3.prompt",
      answer: { value: 40, unit: "kg" },
      tolerance: { kind: "relative", fraction: 0.05 },
      hint1Key: "fx.s3.hint1",
      hint2Key: "fx.s3.hint2",
      hint3Key: "fx.s3.hint3",
      misconceptions: [],
      solutionKey: "fx.s3.solution",
    },
  ];
}

export function makeLesson(
  opts: {
    budget?: number;
    steps?: StepConfig[];
    problems?: ProblemConfig[];
  } = {},
): LessonConfig {
  const problems: ProblemConfig[] = opts.problems ?? [
    {
      id: "p1",
      problemType: "arithmetic",
      givens: [
        { id: "g1", labelKey: "fx.p1.g1.label", value: 5, unit: "kg" },
        { id: "g2", labelKey: "fx.p1.g2.label", value: 3, unit: null },
      ],
      assumptionKeys: ["fx.p1.assumption"],
      budget: opts.budget ?? 5,
      steps: opts.steps ?? makeSteps(),
    },
  ];
  return {
    id: "arithmetic-lesson",
    predict: { keys: ["fx.predict.1"] },
    observe: { keys: ["fx.observe.1"] },
    explain: { keys: ["fx.explain.1"] },
    problems,
  };
}

function lessonKeys(lesson: LessonConfig): string[] {
  const keys = new Set<string>();
  for (const phase of [lesson.predict, lesson.observe, lesson.explain]) {
    phase.keys.forEach((k) => keys.add(k));
  }
  for (const p of lesson.problems) {
    p.assumptionKeys.forEach((k) => keys.add(k));
    p.givens.forEach((g) => keys.add(g.labelKey));
    for (const s of p.steps) {
      keys.add(s.promptKey);
      keys.add(s.hint1Key);
      keys.add(s.hint2Key);
      keys.add(s.hint3Key);
      keys.add(s.solutionKey);
      for (const m of s.misconceptions) {
        keys.add(m.nameKey);
        keys.add(m.reasonKey);
      }
    }
  }
  ENGINE_MESSAGE_KEYS.forEach((k) => keys.add(k));
  return [...keys];
}

// Complete merged set for the lesson. Never merged with the shared catalogues.
export function testCatalogues(lesson: LessonConfig): Catalogues {
  const en: Catalogue = {};
  const bn: Catalogue = {};
  for (const key of lessonKeys(lesson)) {
    en[key] = `English text for ${key}`;
    bn[key] = { text: `Bengali text for ${key}`, review: "needs-review" };
  }
  return { en, bn };
}

// Depth-first walk of every command sequence up to maxDepth. One `update` call
// per node, made from the parent's state (sequences are never replayed).
// `alphabet` is a fixed list, or a function of the parent state (the correct
// answer differs per Step). `path` holds the commands from `start` to the child.
export type Alphabet = Command[] | ((state: State) => Command[]);
export type Visit = (
  parent: State,
  command: Command,
  child: State,
  events: EngineEvent[],
  path: readonly Command[],
  result: CommandResult,
) => void;
export function walkSequences(
  start: State,
  alphabet: Alphabet,
  maxDepth: number,
  visit: Visit,
  config: LessonConfig,
): void {
  const path: Command[] = [];
  const walk = (parent: State, depth: number): void => {
    if (depth >= maxDepth) return;
    const commands = typeof alphabet === "function" ? alphabet(parent) : alphabet;
    for (const command of commands) {
      const out = update(parent, command, config);
      path.push(command);
      visit(parent, command, out.state, out.events, path, out.result);
      walk(out.state, depth + 1);
      path.pop();
    }
  };
  walk(start, 0);
}
