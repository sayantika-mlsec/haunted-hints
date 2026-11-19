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
  /** Radius of the glow circle for a bright bulb. Larger than glowR. */
  brightGlowR: number;
  base: { x: number; y: number; width: number; height: number };
  /** Zigzag filament as one path. */
  filament: string;
  /** The two halves of a broken filament. */
  filamentHalves: [string, string];
  rays: RayGeometry[];
  outerRays: RayGeometry[];
  label: { x: number; y: number };
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface LabelSpot {
  x: number;
  y: number;
}

export interface LayoutOptions {
  idealLines: number;
  ammeter: boolean;
}

export interface Layout {
  width: number;
  height: number;
  /** Straight wire pieces. */
  wireSegments: Segment[];
  /** Wire paths, built from `wireSegments`. */
  wires: string[];
  battery: {
    x: number;
    y: number;
    width: number;
    height: number;
    labelX: number;
    labelY: number;
    plus: { h: Segment; v: Segment };
    minus: Segment;
    voltage: LabelSpot;
    idealLines: LabelSpot[];
  };
  ammeter: { cx: number; cy: number; r: number; symbol: LabelSpot; reading: LabelSpot };
  bulbs: BulbGeometry[];
}

const WIDTH = 400;
const HEIGHT = 220;
const LEFT = 60;
const RIGHT = 340;
const TOP = 50;
const BOTTOM = 190;
const GLASS_R = 22;
const AMMETER_R = 13;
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
    brightGlowR: GLASS_R + 14,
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
export function layoutFor(
  arrangement: Arrangement,
  bulbCount: number,
  options: LayoutOptions,
): Layout {
  const span = RIGHT - LEFT;
  const xs: number[] = [];
  for (let i = 0; i < bulbCount; i += 1) {
    xs.push(LEFT + ((i + 1) * span) / (bulbCount + 1));
  }
  const bx = LEFT;
  const by = 130;
  const idealLines: LabelSpot[] = [];
  for (let i = 0; i < options.idealLines; i += 1) {
    idealLines.push({ x: LEFT + 32, y: 134 + i * 14 });
  }
  const battery = {
    x: LEFT - 20,
    y: 110,
    width: 40,
    height: 40,
    labelX: LEFT + 32,
    labelY: 134,
    plus: {
      h: { x1: bx - 15, y1: by, x2: bx - 5, y2: by },
      v: { x1: bx - 10, y1: by - 5, x2: bx - 10, y2: by + 5 },
    },
    minus: { x1: bx + 5, y1: by, x2: bx + 15, y2: by },
    voltage: { x: LEFT + 32, y: 120 },
    idealLines,
  };
  const lastBulbX = xs.length > 0 ? (xs[xs.length - 1] as number) : RIGHT;
  const bottomEnd = arrangement === "parallel" ? lastBulbX : RIGHT;
  const ammeterMid = (LEFT + bottomEnd) / 2;
  const ammeter = {
    cx: ammeterMid,
    cy: BOTTOM,
    r: AMMETER_R,
    symbol: { x: ammeterMid, y: BOTTOM + 4 },
    reading: { x: ammeterMid, y: BOTTOM - AMMETER_R - 8 },
  };
  const seg = (x1: number, y1: number, x2: number, y2: number): Segment => ({ x1, y1, x2, y2 });
  const toPath = (s: Segment): string => "M " + s.x1 + " " + s.y1 + " L " + s.x2 + " " + s.y2;
  let wireSegments: Segment[];
  let bulbY: number;
  if (arrangement === "parallel") {
    const lastX = lastBulbX;
    wireSegments = [
      seg(LEFT, 110, LEFT, TOP),
      seg(LEFT, TOP, lastX, TOP),
      seg(LEFT, 150, LEFT, BOTTOM),
      ...(options.ammeter
        ? [seg(LEFT, BOTTOM, ammeterMid - AMMETER_R, BOTTOM), seg(ammeterMid + AMMETER_R, BOTTOM, lastX, BOTTOM)]
        : [seg(LEFT, BOTTOM, lastX, BOTTOM)]),
      ...xs.map((x) => seg(x, TOP, x, BOTTOM)),
    ];
    bulbY = 100;
  } else {
    wireSegments = [
      seg(LEFT, 110, LEFT, TOP),
      seg(LEFT, TOP, RIGHT, TOP),
      seg(RIGHT, TOP, RIGHT, BOTTOM),
      ...(options.ammeter
        ? [seg(RIGHT, BOTTOM, ammeterMid + AMMETER_R, BOTTOM), seg(ammeterMid - AMMETER_R, BOTTOM, LEFT, BOTTOM)]
        : [seg(RIGHT, BOTTOM, LEFT, BOTTOM)]),
      seg(LEFT, BOTTOM, LEFT, 150),
    ];
    bulbY = TOP;
  }
  return {
    width: WIDTH,
    height: HEIGHT,
    wireSegments,
    wires: wireSegments.map(toPath),
    battery,
    ammeter,
    bulbs: xs.map((x) => bulbAt(x, bulbY)),
  };
}