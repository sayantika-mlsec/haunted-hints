import type { ReactNode } from "react";
import { KEYS } from "../keys";
import { anchorClass } from "./layout";
import type { BulbGeometry, RayGeometry } from "./layout";
import type { BulbModel } from "./types";

function Ray(props: { ray: RayGeometry; outer: boolean }): ReactNode {
  const { ray } = props;
  return (
    <line
      className={props.outer ? "hh-bulb__ray hh-bulb__ray--outer" : "hh-bulb__ray"}
      x1={ray.x1}
      y1={ray.y1}
      x2={ray.x2}
      y2={ray.y2}
    />
  );
}

/** One bulb as a single group. The caller sets the React key. */
export function Bulb(props: {
  model: BulbModel;
  geometry: BulbGeometry;
  t: (key: string) => string;
}): ReactNode {
  const { model, geometry: g, t } = props;
  const bright = model.state === "lit" && model.brightness === "bright";
  const className = "hh-bulb hh-bulb--" + model.state + (bright ? " hh-bulb--bright" : "");
  const labelText = model.label.kind === "text" ? model.label.text : t(KEYS.circuit.unknownMarker);

  const neck = <path className="hh-bulb__neck" d={g.neck} />;
  const glass = <circle className="hh-bulb__glass" cx={g.cx} cy={g.cy} r={g.r} />;
  const highlight = <path className="hh-bulb__highlight" d={g.highlight} />;
  const supports = (
    <>
      <path className="hh-bulb__support" d={g.supports[0]} />
      <path className="hh-bulb__support" d={g.supports[1]} />
    </>
  );
  const base = (
    <>
      <rect
        className="hh-bulb__base"
        x={g.base.x}
        y={g.base.y}
        width={g.base.width}
        height={g.base.height}
      />
      <path className="hh-bulb__ridge" d={g.ridges[0]} />
      <path className="hh-bulb__ridge" d={g.ridges[1]} />
      <path className="hh-bulb__tip" d={g.tip} />
    </>
  );
  const name =
    g.name !== null && model.nameKey !== undefined ? (
      <text className={"hh-bulb__name " + anchorClass(g.name)} x={g.name.x} y={g.name.y}>
        {t(model.nameKey)}
      </text>
    ) : null;
  const label = (
    <text className={"hh-bulb__label " + anchorClass(g.label)} x={g.label.x} y={g.label.y}>
      {labelText}
    </text>
  );
  const filament = <path className="hh-bulb__filament" d={g.filament} />;

  // Every glow and halo circle is drawn first, so it sits behind the whole bulb.
  let behind: ReactNode = null;
  if (model.state === "flicker") {
    behind = <circle className="hh-bulb__glow" cx={g.cx} cy={g.cy} r={g.glowR} />;
  } else if (model.state === "lit") {
    const [inner, outer] = bright ? g.brightHaloR : g.haloR;
    behind = (
      <>
        <circle className="hh-bulb__halo hh-bulb__halo--outer" cx={g.cx} cy={g.cy} r={outer} />
        <circle className="hh-bulb__halo hh-bulb__halo--inner" cx={g.cx} cy={g.cy} r={inner} />
        <circle className="hh-bulb__glow" cx={g.cx} cy={g.cy} r={bright ? g.brightGlowR : g.glowR} />
      </>
    );
  }

  let middle: ReactNode;
  if (model.state === "dark") {
    middle = filament;
  } else if (model.state === "flicker") {
    middle = (
      <>
        <path className="hh-bulb__filament-half" d={g.filamentHalves[0]} />
        <path className="hh-bulb__filament-half" d={g.filamentHalves[1]} />
      </>
    );
  } else {
    middle = (
      <>
        {filament}
        {g.rays.map((ray) => (
          <Ray key={"in-" + String(ray.x2) + "-" + String(ray.y2)} ray={ray} outer={false} />
        ))}
        {bright
          ? g.outerRays.map((ray) => (
              <Ray key={"out-" + String(ray.x2) + "-" + String(ray.y2)} ray={ray} outer={true} />
            ))
          : null}
      </>
    );
  }

  return (
    <g className={className} aria-hidden="true">
      {behind}
      {neck}
      {glass}
      {highlight}
      {supports}
      {middle}
      {base}
      {name}
      {label}
    </g>
  );
}
