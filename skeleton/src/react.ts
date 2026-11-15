import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { LessonEngine } from "./engine";
import { translate } from "./i18n";
import type { Catalogues, CommandResult, State } from "./types";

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

/**
 * Returns a translate function bound to the engine's current language.
 * No fallback: a missing key throws MissingTranslationError.
 */
export function useTranslate(engine: LessonEngine, catalogues: Catalogues): (key: string) => string {
  const state = useSyncExternalStore(engine.subscribeState, engine.getState);
  const language = state.language;
  return useCallback((key: string) => translate(catalogues, key, language), [catalogues, language]);
}