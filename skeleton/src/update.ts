import { checkAnswer } from "./check";
import type { CheckResult } from "./check";
import {
  MESSAGE_KEY_EMPTY_INPUT,
  MESSAGE_KEY_NOT_A_NUMBER,
  MESSAGE_KEY_OUT_OF_RANGE,
  MESSAGE_KEY_UNIT_MISMATCH,
  MESSAGE_KEY_UNIT_MISSING,
} from "./constants";
import { parseAnswer } from "./parse";
import type {
  ProblemConfig,
  StepConfig,
  Command,
  CommandResult,
  EngineEvent,
  ErrorCode,
  EventCommon,
  Language,
  LessonConfig,
  Phase,
  State,
} from "./types";

export interface UpdateOutput {
  state: State;
  events: EngineEvent[];
  result: CommandResult;
}

// Event fields other than the common ones (distributes over the union).
type EventBody = EngineEvent extends infer E
  ? E extends EngineEvent
    ? Omit<E, keyof EventCommon>
    : never
  : never;

const NEXT_PHASE: Partial<Record<Phase, Phase>> = {
  predict: "observe",
  observe: "explain",
  explain: "practise",
};

function isLanguage(value: string): value is Language {
  return value === "en" || value === "bn";
}

/** State outside `practise`: every problem/step field and feedback is null. */
function nonPractiseState(language: Language, phase: Phase): State {
  return {
    language,
    phase,
    problemId: null,
    stepId: null,
    stepIndex: null,
    hintLevel: null,
    budgetRemaining: null,
    budget: null,
    answerState: null,
    feedback: null,
    stepStatus: [],
  };
}

/** First Step of the first Problem: Hint_Level 0, full budget, `pending`. */
export function practiseStateAt(config: LessonConfig, language: Language): State {
  const problem = config.problems[0];
  return {
    language,
    phase: "practise",
    problemId: problem.id,
    stepId: problem.steps[0].id,
    stepIndex: 0,
    hintLevel: 0,
    budgetRemaining: problem.budget,
    budget: problem.budget,
    answerState: "pending",
    feedback: null,
    stepStatus: problem.steps.map(() => "unresolved" as const),
  };
}

export function initialState(config: LessonConfig, language: Language): State {
  void config;
  return nonPractiseState(language, "predict");
}

function commonFields(config: LessonConfig, state: State): EventCommon {
  return {
    lessonId: config.id,
    phase: state.phase,
    problemId: state.problemId,
    stepId: state.stepId,
    stepIndex: state.stepIndex,
    hintLevel: state.hintLevel,
    budgetRemaining: state.budgetRemaining,
    budget: state.budget,
    answerState: state.answerState,
  };
}

/** Decision (d): common fields come from the final state. */
function withCommon(config: LessonConfig, state: State, bodies: EventBody[]): EngineEvent[] {
  const common = commonFields(config, state);
  return bodies.map((body) => ({ ...common, ...body }) as EngineEvent);
}

/** Decision (c): same state object, no events. */
function fail(state: State, code: ErrorCode, command: Command["type"]): UpdateOutput {
  return {
    state,
    events: [],
    result: { ok: false, code, command, phase: state.phase },
  };
}

export function update(state: State, command: Command, config: LessonConfig): UpdateOutput {
  switch (command.type) {
    case "setLanguage": {
      if (!isLanguage(command.language)) {
        return fail(state, "language-unsupported", "setLanguage");
      }
      if (command.language === state.language) {
        return { state, events: [], result: { ok: true } };
      }
      const next: State = { ...state, language: command.language };
      return {
        state: next,
        events: withCommon(config, next, [
          { type: "language-changed", from: state.language, to: command.language },
        ]),
        result: { ok: true },
      };
    }
    case "nextPhase": {
      const to = NEXT_PHASE[state.phase];
      if (to === undefined) return fail(state, "wrong-phase", "nextPhase");
      const next =
        to === "practise"
          ? practiseStateAt(config, state.language)
          : nonPractiseState(state.language, to);
      return {
        state: next,
        events: withCommon(config, next, [{ type: "phase-changed", from: state.phase, to }]),
        result: { ok: true },
      };
    }
    case "submit":
      return submit(state, command.text, command.unit, config);
    case "advance":
      return advance(state, config);
  }
}

const REJECT_KEYS = {
  "empty-input": MESSAGE_KEY_EMPTY_INPUT,
  "not-a-number": MESSAGE_KEY_NOT_A_NUMBER,
  "out-of-range": MESSAGE_KEY_OUT_OF_RANGE,
  "unit-missing": MESSAGE_KEY_UNIT_MISSING,
} as const;

function problemOf(state: State, config: LessonConfig): ProblemConfig {
  const problem = config.problems.find((p) => p.id === state.problemId);
  if (problem === undefined) throw new Error("update: state problemId not in config");
  return problem;
}

function isEnded(state: State): boolean {
  return !state.stepStatus.includes("unresolved");
}

/** Hint key for a Hint_Level (null at level 0). */
function hintKeyFor(step: StepConfig, level: number): string | null {
  if (level === 1) return step.hint1Key;
  if (level === 2) return step.hint2Key;
  if (level === 3) return step.hint3Key;
  return null;
}

function submit(
  state: State,
  text: string,
  unit: string | null,
  config: LessonConfig,
): UpdateOutput {
  if (state.phase !== "practise") return fail(state, "wrong-phase", "submit");
  if (isEnded(state)) return fail(state, "problem-ended", "submit");
  if (state.answerState === "correct" || state.answerState === "revealed") {
    return fail(state, "step-resolved", "submit");
  }
  const problem = problemOf(state, config);
  const step = problem.steps[state.stepIndex as number];

  const parsed = parseAnswer(text);
  let rejection: keyof typeof REJECT_KEYS | null = null;
  let checked: CheckResult | null = null;
  if (!parsed.ok) {
    rejection = parsed.reason;
  } else {
    checked = checkAnswer(step, parsed.value, unit);
    if (checked.kind === "rejected") rejection = checked.reason;
  }

  if (rejection !== null) {
    // Decision k: only feedback changes; new State object; no event.
    const messageKey = REJECT_KEYS[rejection];
    const next: State = {
      ...state,
      feedback: {
        hintKey: hintKeyFor(step, state.hintLevel as number),
        misconception: null,
        messageKey,
      },
    };
    return {
      state: next,
      events: [],
      result: { ok: true, answer: { kind: "rejected", reason: rejection, messageKey } },
    };
  }

  if (checked !== null && checked.kind === "correct") {
    const stepStatus = state.stepStatus.map((s, i) =>
      i === state.stepIndex ? ("solved" as const) : s,
    );
    const next: State = { ...state, answerState: "correct", feedback: null, stepStatus };
    const bodies: EventBody[] = [{ type: "answer-correct" }];
    if (!stepStatus.includes("unresolved")) {
      bodies.push({
        type: "problem-ended",
        endReason: "completed",
        stepsSolved: stepStatus.filter((s) => s === "solved").length,
        stepsRevealed: stepStatus.filter((s) => s === "revealed").length,
        wrongTries: (next.budget as number) - (next.budgetRemaining as number),
      });
    }
    return {
      state: next,
      events: withCommon(config, next, bodies),
      result: { ok: true, answer: { kind: "correct" } },
    };
  }

  if (checked === null || checked.kind !== "wrong") {
    throw new Error("update: unreachable check result");
  }
  return wrongTry(state, problem, checked.reason, checked.misconception, config);
}

function revealedBody(step: StepConfig, reason: "budget" | "ladder"): EventBody {
  return {
    type: "step-revealed",
    reason,
    revealedStepId: step.id,
    solutionKey: step.solutionKey,
    correctAnswer: step.answer,
  };
}

function endedBody(
  state: State,
  endReason: "completed" | "budget-exhausted",
): EventBody {
  return {
    type: "problem-ended",
    endReason,
    stepsSolved: state.stepStatus.filter((s) => s === "solved").length,
    stepsRevealed: state.stepStatus.filter((s) => s === "revealed").length,
    wrongTries: (state.budget as number) - (state.budgetRemaining as number),
  };
}

/** Rules 1 to 6 of the design rule table. */
function wrongTry(
  state: State,
  problem: ProblemConfig,
  reason: "incorrect-value" | "unit-mismatch",
  matched: { id: string; nameKey: string; reasonKey: string } | null,
  config: LessonConfig,
): UpdateOutput {
  const index = state.stepIndex as number;
  const step = problem.steps[index];
  const budgetRemaining = (state.budgetRemaining as number) - 1; // rule 1
  const hintLevel = state.hintLevel as number;
  const messageKey = reason === "unit-mismatch" ? MESSAGE_KEY_UNIT_MISMATCH : null;
  const bodies: EventBody[] = [{ type: "answer-wrong", reason }];
  // Rule 2: never for unit-mismatch (checkAnswer already returns null there).
  const misconception = reason === "unit-mismatch" ? null : matched;
  const fbMisconception =
    misconception === null
      ? null
      : { nameKey: misconception.nameKey, reasonKey: misconception.reasonKey };
  if (misconception !== null) {
    bodies.push({
      type: "misconception-matched",
      id: misconception.id,
      nameKey: misconception.nameKey,
      reasonKey: misconception.reasonKey,
    });
  }
  const outcome = {
    kind: "wrong" as const,
    reason,
    messageKey,
    misconception,
  };

  if (budgetRemaining === 0) {
    // Rule 3 (decision e): current Step, then every later Step, in one call.
    const stepStatus = state.stepStatus.map((s, i) => (i >= index ? ("revealed" as const) : s));
    for (let i = index; i < problem.steps.length; i++) {
      bodies.push(revealedBody(problem.steps[i], "budget"));
    }
    bodies.push({ type: "budget-exhausted" });
    const next: State = {
      ...state,
      budgetRemaining,
      answerState: "revealed",
      feedback: { hintKey: null, misconception: fbMisconception, messageKey },
      stepStatus,
    };
    bodies.push(endedBody(next, "budget-exhausted"));
    return {
      state: next,
      events: withCommon(config, next, bodies),
      result: { ok: true, answer: outcome },
    };
  }

  if (hintLevel < 3) {
    // Rule 4.
    const level = hintLevel + 1;
    const hintKey = hintKeyFor(step, level) as string;
    bodies.push({ type: "hint-shown", hintKey });
    const next: State = {
      ...state,
      budgetRemaining,
      hintLevel: level,
      answerState: "wrong",
      feedback: { hintKey, misconception: fbMisconception, messageKey },
    };
    return {
      state: next,
      events: withCommon(config, next, bodies),
      result: { ok: true, answer: outcome },
    };
  }

  // Rule 5: ladder reveal. Rule 6: Phase stays practise.
  const stepStatus = state.stepStatus.map((s, i) => (i === index ? ("revealed" as const) : s));
  bodies.push(revealedBody(step, "ladder"));
  const next: State = {
    ...state,
    budgetRemaining,
    answerState: "revealed",
    feedback: { hintKey: null, misconception: fbMisconception, messageKey },
    stepStatus,
  };
  if (!stepStatus.includes("unresolved")) bodies.push(endedBody(next, "completed"));
  return {
    state: next,
    events: withCommon(config, next, bodies),
    result: { ok: true, answer: outcome },
  };
}

function advance(state: State, config: LessonConfig): UpdateOutput {
  if (state.phase !== "practise") return fail(state, "wrong-phase", "advance");
  if (state.answerState === "pending" || state.answerState === "wrong") {
    return fail(state, "not-allowed", "advance");
  }
  const problem = problemOf(state, config);
  const previousStepId = state.stepId as string;

  if (!isEnded(state)) {
    const index = (state.stepIndex as number) + 1;
    const next: State = {
      ...state,
      stepId: problem.steps[index].id,
      stepIndex: index,
      hintLevel: 0,
      answerState: "pending",
      feedback: null,
    };
    return {
      state: next,
      events: withCommon(config, next, [
        { type: "step-advanced", previousStepId, newStepId: problem.steps[index].id },
      ]),
      result: { ok: true },
    };
  }

  const problemIndex = config.problems.findIndex((p) => p.id === problem.id);
  const following = config.problems[problemIndex + 1];
  if (following !== undefined) {
    const next: State = {
      ...state,
      problemId: following.id,
      stepId: following.steps[0].id,
      stepIndex: 0,
      hintLevel: 0,
      budgetRemaining: following.budget,
      budget: following.budget,
      answerState: "pending",
      feedback: null,
      stepStatus: following.steps.map(() => "unresolved" as const),
    };
    return {
      state: next,
      events: withCommon(config, next, [
        { type: "step-advanced", previousStepId, newStepId: following.steps[0].id },
      ]),
      result: { ok: true },
    };
  }

  const next = nonPractiseState(state.language, "completed");
  return {
    state: next,
    events: withCommon(config, next, [
      { type: "phase-changed", from: "practise", to: "completed" },
    ]),
    result: { ok: true },
  };
}
