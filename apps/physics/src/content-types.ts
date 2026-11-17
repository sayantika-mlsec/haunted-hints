import type { Catalogues, LessonConfig, LessonEngine } from "skeleton";
import type { DecimalsFor } from "skeleton/react";
import type { CircuitTable } from "./practise/practise-circuit-model";
import type { LessonId } from "./start-hash";

export interface PhysicsContent {
  lessons: Readonly<Record<LessonId, LessonConfig>>;
  catalogues: Catalogues;
  circuitTable: CircuitTable;
  decimalsFor: DecimalsFor;
}

export interface Session {
  slot: LessonId;
  lesson: LessonConfig;
  engine: LessonEngine;
}
