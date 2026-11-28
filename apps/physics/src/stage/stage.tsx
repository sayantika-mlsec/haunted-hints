import type { ReactNode } from "react";
import type { Catalogues, LessonConfig, LessonEngine } from "skeleton";
import { useLessonEngine, useTranslate } from "skeleton/react";
import type { DecimalsFor } from "skeleton/react";
import { KEYS } from "../keys";
import { PractiseCircuit } from "../practise/practise-circuit";
import type { CircuitTable } from "../practise/practise-circuit-model";
import { stageStatus } from "./stage-model";

/**
 * The Stage of the Practise step: caption, the existing circuit and a status
 * line. The circuit is composed unchanged. Outside the `practise` Phase it renders nothing.
 */
export function Stage(props: {
  engine: LessonEngine;
  catalogues: Catalogues;
  lesson: LessonConfig;
  table: CircuitTable;
  decimalsFor: DecimalsFor;
}): ReactNode {
  const { engine, catalogues, lesson, table, decimalsFor } = props;
  const { state } = useLessonEngine(engine);
  const t = useTranslate(engine, catalogues);
  if (state.phase !== "practise" || state.answerState === null) return null;
  const status = stageStatus(state.answerState, state.feedback);
  return (
    <div className="hh-physics-stage">
      <div className="hh-physics-stage__shade" aria-hidden="true" />
      <div className="hh-physics-spider" aria-hidden="true" />
      <p className="hh-physics-stage__caption">{t(KEYS.stage.caption)}</p>
      <PractiseCircuit
        engine={engine}
        catalogues={catalogues}
        lesson={lesson}
        table={table}
        decimalsFor={decimalsFor}
      />
      <p className="hh-physics-stage__status" data-state={state.answerState}>
        {t(status.textKey)}
        {status.causeNameKey === null ? null : (
          <>
            {" "}
            {t(KEYS.stage.status.cause)} {t(status.causeNameKey)}
          </>
        )}
      </p>
    </div>
  );
}
