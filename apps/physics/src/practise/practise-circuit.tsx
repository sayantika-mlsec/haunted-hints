import type { ReactNode } from "react";
import type { Catalogues, LessonConfig, LessonEngine } from "skeleton";
import { useLessonEngine, useTranslate } from "skeleton/react";
import type { DecimalsFor } from "skeleton/react";
import { Circuit } from "../circuit/circuit";
import { buildPractiseCircuitModel } from "./practise-circuit-model";
import type { CircuitTable } from "./practise-circuit-model";

/**
 * The circuit of the current Problem. It reads the engine State on every render
 * and keeps no copy of it. Outside the `practise` Phase it renders nothing.
 */
export function PractiseCircuit(props: {
  engine: LessonEngine;
  catalogues: Catalogues;
  lesson: LessonConfig;
  table: CircuitTable;
  decimalsFor: DecimalsFor;
}): ReactNode {
  const { engine, catalogues, lesson, table, decimalsFor } = props;
  const { state } = useLessonEngine(engine);
  const t = useTranslate(engine, catalogues);
  const model = buildPractiseCircuitModel({ state, lesson, table, decimalsFor });
  return model === null ? null : <Circuit model={model} t={t} />;
}
