import { initialState, update } from "./update";
import { validateLesson } from "./validate";
import type { ValidationError } from "./validate";
import type {
  Catalogues,
  CommandResult,
  EngineEvent,
  LessonConfig,
  PhaseContent,
  State,
} from "./types";

// The package targets ES2022 only (no DOM lib), so declare the one global it uses.
declare const console: { error(...args: unknown[]): void };

export type Listener = (event: EngineEvent) => void;

export type CreateResult =
  | { ok: true; engine: LessonEngine }
  | { ok: false; code: "language-unsupported" }
  | { ok: false; code: "config-invalid"; errors: ValidationError[] };

export interface LessonEngine {
  getState(): State;
  getPhaseContent(): PhaseContent | null;
  submit(text: string, unit: string | null): CommandResult;
  advance(): CommandResult;
  nextPhase(): CommandResult;
  setLanguage(language: string): CommandResult;
  /** Engine_Events only. Stable function, not `this`-bound. */
  subscribe(listener: Listener): () => void;
  /** Once per committed state, after all events. Stable function, not `this`-bound. */
  subscribeState(subscriber: () => void): () => void;
}

/** Decision (a): deep-freeze each committed state. */
function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as object)) deepFreeze(child);
  }
  return value;
}

export function createLessonEngine(
  config: LessonConfig,
  catalogues: Catalogues,
  language: string,
): CreateResult {
  if (language !== "en" && language !== "bn") {
    return { ok: false, code: "language-unsupported" };
  }
  const errors = validateLesson(config, catalogues);
  if (errors.length > 0) return { ok: false, code: "config-invalid", errors };

  let current: State = deepFreeze(initialState(config, language));

  const listeners: Listener[] = [];
  const stateSubscribers: Array<() => void> = [];

  function remove<T>(list: T[], item: T): void {
    const i = list.indexOf(item);
    if (i >= 0) list.splice(i, 1);
  }

  function run(command: Parameters<typeof update>[1]): CommandResult {
    const out = update(current, command, config);
    if (out.state === current) return out.result;
    current = deepFreeze(out.state);
    for (const event of out.events) {
      for (const listener of [...listeners]) {
        try {
          listener(event);
        } catch (error) {
          console.error("Listener threw:", error);
        }
      }
    }
    for (const subscriber of [...stateSubscribers]) {
      try {
        subscriber();
      } catch (error) {
        console.error("State subscriber threw:", error);
      }
    }
    return out.result;
  }

  const engine: LessonEngine = {
    getState: () => current,
    getPhaseContent: () => {
      switch (current.phase) {
        case "predict":
          return config.predict;
        case "observe":
          return config.observe;
        case "explain":
          return config.explain;
        default:
          return null;
      }
    },
    submit: (text, unit) => run({ type: "submit", text, unit }),
    advance: () => run({ type: "advance" }),
    nextPhase: () => run({ type: "nextPhase" }),
    setLanguage: (lang) => run({ type: "setLanguage", language: lang }),
    subscribe: (listener) => {
      listeners.push(listener);
      return () => remove(listeners, listener);
    },
    subscribeState: (subscriber) => {
      stateSubscribers.push(subscriber);
      return () => remove(stateSubscribers, subscriber);
    },
  };
  return { ok: true, engine };
}
