import type { Arrangement } from "./types";

export interface RayGeometry {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface BulbGeometry {
  cx: number;
  cy: number;
  /** Radius of the glass circle. */
  r: number;
  /** Radius of the glow circle. */
  glowR: number;
  base: { x: number; y: number; width: number; height: number };
  /** Zigzag filament as one path. */
  filament: string;
  /** The two halves of a broken filament. */
  filamentHalves: [string, string];
  rays: RayGeometry[];
  outerRays: RayGeometry[];
  label: { x: number; y: number };
}

export interface Layout {
  width: number;
  height: number;
  /** Wire paths. */
  wires: string[];
  battery: { x: number; y: number; width: number; height: number; labelX: number; labelY: number };
  ammeter: { x: number; y: number; width: number; height: number; textX: number; textY: number };
  bulbs: BulbGeometry[];
}

const WIDTH = 400;
const HEIGHT = 220;
const LEFT = 60;
const RIGHT = 340;
const TOP = 50;
const BOTTOM = 190;
const GLASS_R = 22;
const BASE_W = 16;
const BASE_H = 10;

function diagonalRays(cx: number, cy: number, near: number, far: number): RayGeometry[] {
  return [
    { x1: cx - near, y1: cy - near, x2: cx - far, y2: cy - far },
    { x1: cx + near, y1: cy - near, x2: cx + far, y2: cy - far },
    { x1: cx - near, y1: cy + near, x2: cx - far, y2: cy + far },
    { x1: cx + near, y1: cy + near, x2: cx + far, y2: cy + far },
  ];
}

function bulbAt(cx: number, cy: number): BulbGeometry {
  const left = cx - 8;
  const right = cx + 8;
  const low = cy + 8;
  const high = cy - 4;
  return {
    cx,
    cy,
    r: GLASS_R,
    glowR: GLASS_R + 6,
    base: { x: cx - BASE_W / 2, y: cy + GLASS_R, width: BASE_W, height: BASE_H },
    filament:
      "M " + left + " " + low + " L " + (cx - 4) + " " + high + " L " + cx + " " + low +
      " L " + (cx + 4) + " " + high + " L " + right + " " + low,
    filamentHalves: [
      "M " + left + " " + low + " L " + (cx - 4) + " " + high + " L " + (cx - 1) + " " + (cy + 4),
      "M " + (cx + 1) + " " + (cy + 4) + " L " + (cx + 4) + " " + high + " L " + right + " " + low,
    ],
    rays: diagonalRays(cx, cy, 18, 26),
    outerRays: diagonalRays(cx, cy, 30, 36),
    label: { x: cx, y: cy + GLASS_R + BASE_H + 16 },
  };
}

/**
 * Pure geometry for a circuit drawing. A `single` circuit is laid out like a
 * `series` one. Bulbs are spread evenly between the two side wires.
 */
export function layoutFor(arrangement: Arrangement, bulbCount: number): Layout {
  const span = RIGHT - LEFT;
  const xs: number[] = [];
  for (let i = 0; i < bulbCount; i += 1) {
    xs.push(LEFT + ((i + 1) * span) / (bulbCount + 1));
  }
  const battery = { x: LEFT - 20, y: 110, width: 40, height: 40, labelX: LEFT + 32, labelY: 134 };
  const ammeterMid = (LEFT + RIGHT) / 2;
  const ammeter = {
    x: ammeterMid - 30,
    y: BOTTOM - 12,
    width: 60,
    height: 24,
    textX: ammeterMid,
    textY: BOTTOM + 4,
  };
  if (arrangement === "parallel") {
    const lastX = xs.length > 0 ? (xs[xs.length - 1] as number) : RIGHT;
    const wires = [
      "M " + LEFT + " 110 V " + TOP + " H " + lastX,
      "M " + LEFT + " 150 V " + BOTTOM + " H " + lastX,
    ];
    for (const x of xs) wires.push("M " + x + " " + TOP + " V " + BOTTOM);
    return {
      width: WIDTH,
      height: HEIGHT,
      wires,
      battery,
      ammeter,
      bulbs: xs.map((x) => bulbAt(x, 100)),
    };
  }
  return {
    width: WIDTH,
    height: HEIGHT,
    wires: ["M " + LEFT + " 110 V " + TOP + " H " + RIGHT + " V " + BOTTOM + " H " + LEFT + " V 150"],
    battery,
    ammeter,
    bulbs: xs.map((x) => bulbAt(x, TOP)),
  };
}
