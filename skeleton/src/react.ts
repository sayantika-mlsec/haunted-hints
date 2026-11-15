import { useMemo, useSyncExternalStore } from "react";
import type { LessonEngine } from "./engine";
import type { CommandResult, State } from "./types";

export interface LessonEngineBinding {
  state: State;
  submit(text: string, unit: string | null): CommandResult;
  advance(): CommandResult;
  nextPhase(): CommandResult;
  setLanguage(language: string): CommandResult;
}

/**
 * Binds a React component to a LessonEngine. It holds no rules and no storage.
 * Command functions pass arguments and results through unchanged.
 */
export function useLessonEngine(engine: LessonEngine): LessonEngineBinding {
  const state = useSyncExternalStore(engine.subscribeState, engine.getState);
  const commands = useMemo(
    () => ({
      submit: (text: string, unit: string | null) => engine.submit(text, unit),
      advance: () => engine.advance(),
      nextPhase: () => engine.nextPhase(),
      setLanguage: (language: string) => engine.setLanguage(language),
    }),
    [engine],
  );
  return { state, ...commands };
}
