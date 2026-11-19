import type { ReactNode } from "react";
import { KEYS } from "../keys";
import type { Layout } from "./layout";

export function Wires(props: { layout: Layout }): ReactNode {
  return (
    <g className="hh-circuit__wires" aria-hidden="true">
      {props.layout.wires.map((d) => (
        <path key={d} className="hh-circuit__wire" d={d} />
      ))}
    </g>
  );
}

export function Battery(props: { layout: Layout; t: (key: string) => string }): ReactNode {
  const b = props.layout.battery;
  return (
    <g className="hh-circuit__battery" aria-hidden="true">
      <rect className="hh-circuit__battery-body" x={b.x} y={b.y} width={b.width} height={b.height} />
      <g className="hh-circuit__battery-plus">
        <line x1={b.plus.h.x1} y1={b.plus.h.y1} x2={b.plus.h.x2} y2={b.plus.h.y2} />
        <line x1={b.plus.v.x1} y1={b.plus.v.y1} x2={b.plus.v.x2} y2={b.plus.v.y2} />
      </g>
      <line
        className="hh-circuit__battery-minus"
        x1={b.minus.x1}
        y1={b.minus.y1}
        x2={b.minus.x2}
        y2={b.minus.y2}
      />
      <text className="hh-circuit__battery-label" x={b.labelX} y={b.labelY}>
        {props.t(KEYS.circuit.batteryIdeal)}
      </text>
    </g>
  );
}

export function Ammeter(props: { layout: Layout; text: string }): ReactNode {
  const a = props.layout.ammeter;
  return (
    <g className="hh-circuit__ammeter" aria-hidden="true">
      <rect className="hh-circuit__ammeter-body" x={a.x} y={a.y} width={a.width} height={a.height} />
      <text className="hh-circuit__ammeter-text" x={a.textX} y={a.textY}>
        {props.text}
      </text>
    </g>
  );
}
