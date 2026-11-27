import type { ReactNode } from "react";
import type { Catalogues, LessonEngine } from "skeleton";
import { displayNumber } from "skeleton";
import { useLessonEngine, useTranslate } from "skeleton/react";
import { KEYS } from "../keys";

const HINT_COUNT = 3;

type NoteState = Pick<ReturnType<LessonEngine["getState"]>, "phase" | "hintLevel" | "feedback">;

/**
 * The heading text "Lantern: Hint N of 3". N is the engine hint level. It is
 * null unless a hint is the current feedback.
 */
export function hintHeadingText(t: (key: string) => string, state: NoteState): string | null {
  const level = state.hintLevel;
  if (state.phase !== "practise" || level === null || level < 1 || !state.feedback?.hintKey) return null;
  return `${t(KEYS.hint.helper)}: ${t(KEYS.hint.label)} ${displayNumber(level, 0)} ${t(KEYS.hint.of)} ${displayNumber(HINT_COUNT, 0)}`;
}

/**
 * Heading and timing line for the current hint. `part` picks what to render:
 * both (the default), the heading alone, or the timing line alone. It is shown
 * only while a hint is the current feedback. It reads the engine state only
 * and never touches the typed answer.
 */
export function HintNote(props: {
  engine: LessonEngine;
  catalogues: Catalogues;
  part?: "both" | "heading" | "timing";
}): ReactNode {
  const { engine, catalogues, part = "both" } = props;
  const { state } = useLessonEngine(engine);
  const t = useTranslate(engine, catalogues);
  const heading = hintHeadingText(t, state);
  if (heading === null) return null;
  return (
    <div className="hh-physics-hint-note">
      {part === "timing" ? null : <h3 className="hh-physics-hint-note__heading">{heading}</h3>}
      {part === "heading" ? null : <p className="hh-physics-hint-note__timing">{t(KEYS.hint.timing)}</p>}
    </div>
  );
}
