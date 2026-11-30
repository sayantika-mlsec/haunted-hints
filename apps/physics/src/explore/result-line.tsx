import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import type { DecimalsFor } from "skeleton/react";
import { KEYS } from "../keys";
import type { LessonId } from "../start-hash";
import type { ExploreValues } from "./compute";
import { selectOutcome } from "./outcome";
import type { ExploreData } from "./types";

export function ResultLine(props: {
  slot: LessonId;
  data: ExploreData;
  values: ExploreValues;
  prediction: string;
  t: (key: string) => string;
  decimalsFor: DecimalsFor;
}): ReactNode {
  const { slot, data, values, prediction, t, decimalsFor } = props;
  const option = data.options.find((o) => o.id === prediction);
  if (option === undefined) {
    throw new Error(`ResultLine: prediction ${prediction} is not an option of slot ${slot}`);
  }
  const summary = data.outputs.find((o) => o.id === data.summaryOutputId);
  const pair = Object.prototype.hasOwnProperty.call(values, data.summaryOutputId)
    ? values[data.summaryOutputId]
    : undefined;
  if (summary === undefined || pair === undefined) {
    throw new Error(`ResultLine: summary output ${data.summaryOutputId} is missing`);
  }
  const decimals = decimalsFor(data.summaryOutputId);
  const matched = option.id === selectOutcome(slot, data, values);
  const parts: string[] = [
    t(KEYS.result.linePredicted),
    t(option.labelKey),
    t(KEYS.result.lineObserved),
    t(summary.labelKey),
    displayNumber(pair.before, decimals) + "\u00a0" + summary.unit,
    t(KEYS.result.lineTo),
    displayNumber(pair.after, decimals) + "\u00a0" + summary.unit,
    t(matched ? KEYS.result.lineMatch : KEYS.result.lineNoMatch),
  ];
  return (
    <p className="hh-physics-result-line">
      {parts.map((part, index) => (
        <span key={index}>{index === 0 ? part : " " + part}</span>
      ))}
    </p>
  );
}
