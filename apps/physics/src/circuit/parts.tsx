import type { ReactNode } from "react";
import { anchorClass } from "./layout";
import type { Layout } from "./layout";
import { AMMETER_SYMBOL } from "./symbols";

export function Wires(props: { layout: Layout }): ReactNode {
  return (
    <g className="hh-circuit__wires" aria-hidden="true">
      {props.layout.wires.map((d) => (
        <path key={d} className="hh-circuit__wire" d={d} />
      ))}
    </g>
  );
}

export function Battery(props: {
  layout: Layout;
  voltageText: string | null;
  idealLines: string[];
}): ReactNode {
  const b = props.layout.battery;
  return (
    <g className="hh-circuit__battery" aria-hidden="true">
      <rect className="hh-circuit__battery-body" x={b.x} y={b.y} width={b.width} height={b.height} />
      {b.plates.map((p) => (
        <line key={String(p.x1)} className="hh-circuit__battery-plate" x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} />
      ))}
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
      {props.voltageText !== null ? (
        <text
          className={"hh-circuit__battery-voltage " + anchorClass(b.voltage)}
          x={b.voltage.x}
          y={b.voltage.y}
        >
          {props.voltageText}
        </text>
      ) : null}
      <text className="hh-circuit__battery-label hh-anchor--middle">
        {props.idealLines.map((line, index) => {
          const spot = b.idealLines[index];
          if (spot === undefined) return null;
          return (
            <tspan key={String(index)} x={spot.x} y={spot.y}>
              {line}
            </tspan>
          );
        })}
      </text>
    </g>
  );
}

export function Ammeter(props: { layout: Layout; text: string }): ReactNode {
  const a = props.layout.ammeter;
  return (
    <g className="hh-circuit__ammeter" aria-hidden="true">
      <circle className="hh-circuit__ammeter-body" cx={a.cx} cy={a.cy} r={a.r} />
      <text className={"hh-circuit__ammeter-symbol " + anchorClass(a.symbol)} x={a.symbol.x} y={a.symbol.y}>
        {AMMETER_SYMBOL}
      </text>
      <text className={"hh-circuit__ammeter-text " + anchorClass(a.reading)} x={a.reading.x} y={a.reading.y}>
        {props.text}
      </text>
    </g>
  );
}
