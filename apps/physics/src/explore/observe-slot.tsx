import type { ReactNode } from "react";
import { Button } from "skeleton/react";
import type { DecimalsFor } from "skeleton/react";
import { Circuit } from "../circuit/circuit";
import type { LessonId } from "../start-hash";
import { computeExplore } from "./compute";
import { exploreCircuitModel } from "./circuits";
import { readExploreData } from "./read-data";
import { ResultLine } from "./result-line";
import { ResultTable } from "./result-table";

export function ObserveSlot(props: {
  slot: LessonId;
  data: unknown;
  t: (key: string) => string;
  decimalsFor: DecimalsFor;
  prediction: string | null;
  pressed: boolean;
  onPress: () => void;
  showCircuit?: boolean;
}): ReactNode {
  const { slot, t, decimalsFor, prediction, pressed, onPress, showCircuit = true } = props;
  const data = readExploreData(props.data, slot);
  const values = computeExplore(slot, data);
  if (pressed && prediction === null) {
    throw new Error(`ObserveSlot: slot ${slot} is pressed with no Prediction`);
  }
  const model = exploreCircuitModel({ data, values, side: pressed ? "after" : "before", decimalsFor });
  return (
    <>
      {showCircuit ? <Circuit model={model} t={t} /> : null}
      <Button onClick={onPress}>{t(data.actionKey)}</Button>
      <div aria-live="polite" aria-atomic="true">
        {pressed && prediction !== null ? (
          <>
            <ResultTable data={data} values={values} t={t} decimalsFor={decimalsFor} />
            <ResultLine
              slot={slot}
              data={data}
              values={values}
              prediction={prediction}
              t={t}
              decimalsFor={decimalsFor}
            />
          </>
        ) : null}
      </div>
    </>
  );
}
