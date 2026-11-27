import type { ReactNode } from "react";
import type { Catalogues, LessonConfig, LessonEngine } from "skeleton";
import { useLessonEngine, useTranslate } from "skeleton/react";
import { problemCounter } from "../header/header-model";
import { KEYS } from "../keys";

/** "Problem X of Y" for the active problem. Renders nothing while no problem is active. */
export function ProblemCounter(props: {
  engine: LessonEngine;
  catalogues: Catalogues;
  lesson: LessonConfig;
}): ReactNode {
  const { engine, catalogues, lesson } = props;
  const { state } = useLessonEngine(engine);
  const t = useTranslate(engine, catalogues);
  const counter = problemCounter(state.problemId, lesson.problems);
  if (counter === null) return null;
  return (
    <p className="hh-physics-problem-counter">
      {t(KEYS.header.problem)} {counter.current} {t(KEYS.header.problemOf)} {counter.total}
    </p>
  );
}
