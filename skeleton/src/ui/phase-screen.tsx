import { useEffect, useId, useRef } from "react";
import type { RefObject } from "react";
import type { LessonEngine } from "../engine";
import type { Catalogues, State } from "../types";
import { useLessonEngine, useTranslate } from "../react";
import { Button } from "./button";
import { resolveSlot } from "./slot";
import type { SlotContent } from "./slot";

export type ScreenPhase = "predict" | "observe" | "explain" | "completed";

export interface PhaseScreenProps {
  engine: LessonEngine;
  catalogues: Catalogues;
  nextDisabled?: boolean;
  children?: SlotContent;
}

// Literal tables: the UI_KEYS source check reads string literals, so no built keys.
const PHASE_TITLE_KEYS = {
  predict: "ui.phase.predict.title",
  observe: "ui.phase.observe.title",
  explain: "ui.phase.explain.title",
  completed: "ui.phase.completed.title",
} as const;

const NEXT_LABEL_KEYS = {
  predict: "ui.phase.next",
  observe: "ui.phase.next",
  explain: "ui.phase.start-practise",
} as const;

type InnerProps = PhaseScreenProps & {
  phase: ScreenPhase;
  state: State;
  nextPhase: () => unknown;
  headingRef: RefObject<HTMLHeadingElement | null>;
};

function ActiveScreen(props: InnerProps) {
  const { engine, catalogues, phase, state, nextPhase, headingRef, nextDisabled = false, children } = props;
  const t = useTranslate(engine, catalogues);
  const titleId = useId();
  const content = phase === "completed" ? null : engine.getPhaseContent();
  const keys = content?.keys ?? [];
  return (
    <section aria-labelledby={titleId} className="hh-screen">
      <h2 id={titleId} ref={headingRef} tabIndex={-1} className="hh-screen__heading">
        {t(PHASE_TITLE_KEYS[phase])}
      </h2>
      {phase === "completed" ? (
        <p className="hh-screen__text">{t("ui.phase.completed.message")}</p>
      ) : (
        keys.map((key) => (
          <p key={key} className="hh-screen__text">
            {t(key)}
          </p>
        ))
      )}
      <div className="hh-slot">{resolveSlot(children, { state, keys, data: content?.data })}</div>
      {phase === "completed" ? null : (
        <Button
          variant="primary"
          disabled={nextDisabled}
          onClick={() => {
            nextPhase();
          }}
        >
          {t(NEXT_LABEL_KEYS[phase])}
        </Button>
      )}
    </section>
  );
}

export function PhaseScreen(props: PhaseScreenProps & { phase: ScreenPhase }) {
  const { state, nextPhase } = useLessonEngine(props.engine);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const seenPhase = useRef(state.phase);
  useEffect(() => {
    if (seenPhase.current === state.phase) return;
    seenPhase.current = state.phase;
    if (state.phase === props.phase) headingRef.current?.focus();
  }, [state.phase, props.phase]);
  if (state.phase !== props.phase) return null;
  return <ActiveScreen {...props} state={state} nextPhase={nextPhase} headingRef={headingRef} />;
}
