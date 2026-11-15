import type {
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
    case "advance": {
      if (state.phase !== "practise") return fail(state, "wrong-phase", command.type);
      // TODO(4.2/4.3): in-practise handling of submit and advance.
      return fail(state, "not-allowed", command.type);
    }
  }
}
