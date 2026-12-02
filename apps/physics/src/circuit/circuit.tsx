import type { ReactNode } from "react";
import { Bulb } from "./bulb";
import { circuitAccessibleName } from "./circuit-name";
import { KEYS } from "../keys";
import { layoutFor } from "./layout";
import { Ammeter, Battery, Wires } from "./parts";
import { IDEAL_MAX_EM, splitLabel } from "./text-model";
import type { CircuitModel } from "./types";

/** Draws a finished circuit model. It reads no engine and computes no state. */
export function Circuit(props: { model: CircuitModel; t: (key: string) => string }): ReactNode {
  const { model, t } = props;
  const idealLines = splitLabel(t(KEYS.circuit.batteryIdeal), IDEAL_MAX_EM);
  const layout = layoutFor(model.arrangement, model.bulbs.length, {
    idealLines: idealLines.length,
    ammeter: model.ammeterText !== null,
    named: model.bulbs.some((bulb) => bulb.nameKey !== undefined),
  });
  const viewBox = "0 0 " + String(layout.width) + " " + String(layout.height);
  return (
    <svg
      className="hh-circuit"
      role="img"
      aria-label={circuitAccessibleName(model, t)}
      viewBox={viewBox}
    >
      <Wires layout={layout} />
      <Battery layout={layout} voltageText={model.batteryLabel} idealLines={idealLines} />
      {model.ammeterText !== null ? <Ammeter layout={layout} text={model.ammeterText} /> : null}
      {model.bulbs.map((bulb, index) => {
        const geometry = layout.bulbs[index];
        if (geometry === undefined) return null;
        return (
          <Bulb
            key={bulb.id + ":" + model.replayToken}
            model={bulb}
            geometry={geometry}
            t={t}
          />
        );
      })}
    </svg>
  );
}
