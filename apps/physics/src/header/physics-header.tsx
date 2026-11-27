import type { ReactNode } from "react";
import type { Catalogues, LessonConfig, LessonEngine } from "skeleton";
import { useLessonEngine, useTranslate } from "skeleton/react";
import { KEYS } from "../keys";
import type { LessonId } from "../start-hash";
import { problemCounter, STEP_PHASES, stepStatus } from "./header-model";

export interface PhysicsHeaderProps {
  engine: LessonEngine;
  catalogues: Catalogues;
  lesson: LessonConfig;
  slot: LessonId;
  /** "steps" renders the progress strip alone. Off by default. */
  only?: "steps";
}

/** Subtitle line: topic, lesson number and lesson title. */
export function physicsSubtitle(t: (key: string) => string, slot: LessonId): string {
  return `${t(KEYS.header.topic)} · ${t(KEYS.header.lessonNumber[slot])} · ${t(KEYS.header.lessonTitle[slot])}`;
}

const PHASE_TITLE_KEYS = {
  predict: "ui.phase.predict.title",
  observe: "ui.phase.observe.title",
  explain: "ui.phase.explain.title",
  practise: "ui.phase.practise.title",
} as const;

/** App name, lesson subtitle and four-step progress strip. Reads the engine phase only. */
export function PhysicsHeader({ engine, catalogues, lesson, slot, only }: PhysicsHeaderProps): ReactNode {
  const { state } = useLessonEngine(engine);
  const t = useTranslate(engine, catalogues);
  const counter = problemCounter(state.problemId, lesson.problems);
  const stepsOnly = only === "steps";
  const steps = (
      <ol className="hh-physics-steps" aria-label={t(KEYS.header.progress)}>
        {STEP_PHASES.map((step) => {
          const status = stepStatus(step, state.phase);
          return (
            <li
              key={step}
              className={`hh-physics-steps__item hh-physics-steps__item--${status}`}
              aria-current={status === "current" ? "step" : undefined}
            >
              {status === "done" ? (
                <span className="hh-physics-steps__check" role="img" aria-label={t(KEYS.header.stepDone)}>
                  ✓
                </span>
              ) : null}
              {t(PHASE_TITLE_KEYS[step])}
            </li>
          );
        })}
      </ol>
  );
  if (stepsOnly) return steps;
  return (
    <div className="hh-physics-header">
      <p className="hh-physics-header__name hh-pumpkin">{t(KEYS.header.name)}</p>
      <p className="hh-physics-header__subtitle">{physicsSubtitle(t, slot)}</p>
      {steps}
      {counter === null ? null : (
        <p className="hh-physics-header__counter">
          {t(KEYS.header.problem)} {counter.current} {t(KEYS.header.problemOf)} {counter.total}
        </p>
      )}
    </div>
  );
}
