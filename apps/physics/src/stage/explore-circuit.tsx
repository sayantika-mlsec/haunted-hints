import type { ReactNode } from "react";
import type { Catalogues, LessonEngine } from "skeleton";
import { useLessonEngine, useTranslate } from "skeleton/react";
import type { DecimalsFor } from "skeleton/react";
import { Circuit } from "../circuit/circuit";
import { exploreCircuitModel } from "../explore/circuits";
import { computeExplore } from "../explore/compute";
import { readExploreData } from "../explore/read-data";
import type { LessonId } from "../start-hash";

/**
 * The Stage of the Predict and Observe steps: the same circuit the explore slots draw,
 * built from the same data, values and `pressed` state. Outside those two Phases it renders nothing.
 */
export function ExploreCircuit(props: {
  engine: LessonEngine;
  catalogues: Catalogues;
  slot: LessonId;
  decimalsFor: DecimalsFor;
  pressed: boolean;
}): ReactNode {
  const { engine, catalogues, slot, decimalsFor, pressed } = props;
  const { state } = useLessonEngine(engine);
  const t = useTranslate(engine, catalogues);
  if (state.phase !== "predict" && state.phase !== "observe") return null;
  const content = engine.getPhaseContent();
  if (content === null) return null;
  const data = readExploreData(content.data, slot);
  const values = computeExplore(slot, data);
  const side = state.phase === "observe" && pressed ? "after" : "before";
  const model = exploreCircuitModel({ data, values, side, decimalsFor });
  return (
    <div className="hh-physics-stage">
      <Circuit model={model} t={t} />
    </div>
  );
}
