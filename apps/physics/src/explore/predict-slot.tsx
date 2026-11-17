import type { ReactNode } from "react";
import type { DecimalsFor } from "skeleton/react";
import { Circuit } from "../circuit/circuit";
import type { LessonId } from "../start-hash";
import { computeExplore } from "./compute";
import { exploreCircuitModel } from "./circuits";
import { PredictionGroup } from "./prediction-group";
import { readExploreData } from "./read-data";

export function PredictSlot(props: {
  slot: LessonId;
  data: unknown;
  t: (key: string) => string;
  decimalsFor: DecimalsFor;
  prediction: string | null;
  onPredict: (id: string) => void;
}): ReactNode {
  const { slot, t, decimalsFor, prediction, onPredict } = props;
  const data = readExploreData(props.data, slot);
  const values = computeExplore(slot, data);
  const model = exploreCircuitModel({ data, values, side: "before", decimalsFor });
  return (
    <>
      <Circuit model={model} t={t} />
      <PredictionGroup
        legend={t(data.legendKey)}
        options={data.options.map((option) => ({ id: option.id, label: t(option.labelKey) }))}
        value={prediction}
        onChange={onPredict}
      />
    </>
  );
}
