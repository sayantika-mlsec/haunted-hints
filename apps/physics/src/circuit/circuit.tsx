import type { ReactNode } from "react";
import { Bulb } from "./bulb";
import { circuitAccessibleName } from "./circuit-name";
import { layoutFor } from "./layout";
import { Ammeter, Battery, Wires } from "./parts";
import type { CircuitModel } from "./types";

/** Draws a finished circuit model. It reads no engine and computes no state. */
export function Circuit(props: { model: CircuitModel; t: (key: string) => string }): ReactNode {
  const { model, t } = props;
  const layout = layoutFor(model.arrangement, model.bulbs.length, {
    idealLines: 1,
    ammeter: model.ammeterText !== null,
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
      <Battery layout={layout} t={t} voltageText={model.batteryLabel} />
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
