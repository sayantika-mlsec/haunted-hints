import type { ReactNode } from "react";
import type { Catalogues, LessonEngine } from "skeleton";
import { displayNumber } from "skeleton";
import { useLessonEngine, useTranslate } from "skeleton/react";
import { KEYS } from "../keys";

const HINT_COUNT = 3;

/**
 * Heading and timing line for the current hint: "Lantern: Hint N of 3", then
 * a line about when the answer appears. N is the engine hint level. It is
 * shown only while a hint is the current feedback. It reads the engine state
 * only and never touches the typed answer.
 */
export function HintNote(props: { engine: LessonEngine; catalogues: Catalogues }): ReactNode {
  const { engine, catalogues } = props;
  const { state } = useLessonEngine(engine);
  const t = useTranslate(engine, catalogues);
  const level = state.hintLevel;
  if (state.phase !== "practise" || level === null || level < 1 || !state.feedback?.hintKey) return null;
  return (
    <div className="hh-physics-hint-note">
      <h3 className="hh-physics-hint-note__heading">
        {t(KEYS.hint.helper)}: {t(KEYS.hint.label)} {displayNumber(level, 0)} {t(KEYS.hint.of)}{" "}
        {displayNumber(HINT_COUNT, 0)}
      </h3>
      <p className="hh-physics-hint-note__timing">{t(KEYS.hint.timing)}</p>
    </div>
  );
}
