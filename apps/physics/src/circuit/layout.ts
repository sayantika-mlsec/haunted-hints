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
  label: LabelSpot;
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
  anchor: "start" | "middle" | "end";
}

/** The class that sets the text anchor. Anchors are never set by attribute. */
export function anchorClass(spot: LabelSpot): string {
  return "hh-anchor--" + spot.anchor;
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
    plus: { h: Segment; v: Segment };
    minus: Segment;
    voltage: LabelSpot;
    idealLines: LabelSpot[];
  };
  ammeter: { cx: number; cy: number; r: number; symbol: LabelSpot; reading: LabelSpot };
  bulbs: BulbGeometry[];
}


const WIDTH = 320;
const BASE_HEIGHT = 228;
const LINE_STEP = 25;
const LEFT = 40;
const RIGHT = 280;
const BOTTOM = 144;
const SERIES_TOP = 44;
const PARALLEL_TOP = 36;
const PARALLEL_BULB_Y = 84;
const GLASS_R = 22;
const AMMETER_R = 13;
const BASE_W = 16;
const BASE_H = 10;
const BATTERY_HALF = 20;
const VOLTAGE_Y = 188;
const IDEAL_Y = 213;
const MAX_BULBS = 3;

function diagonalRays(cx: number, cy: number, near: number, far: number): RayGeometry[] {
  return [
    { x1: cx - near, y1: cy - near, x2: cx - far, y2: cy - far },
    { x1: cx + near, y1: cy - near, x2: cx + far, y2: cy - far },
    { x1: cx - near, y1: cy + near, x2: cx - far, y2: cy + far },
    { x1: cx + near, y1: cy + near, x2: cx + far, y2: cy + far },
  ];
}

function bulbAt(cx: number, cy: number, label: LabelSpot): BulbGeometry {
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
    label,
  };
}

function seg(x1: number, y1: number, x2: number, y2: number): Segment {
  return { x1, y1, x2, y2 };
}

function toPath(s: Segment): string {
  return "M " + s.x1 + " " + s.y1 + " L " + s.x2 + " " + s.y2;
}

/**
 * Pure geometry for a circuit drawing, in drawing units (viewBox 320 wide,
 * 228 high plus 25 for each ideal-label line after the first). A `single`
 * circuit is laid out like a `series` one. The battery sits on the bottom wire
 * with its two labels in a column below it. Throws for a bulb count outside 1 to 3.
 */
export function layoutFor(
  arrangement: Arrangement,
  bulbCount: number,
  options: LayoutOptions,
): Layout {
  if (!Number.isInteger(bulbCount) || bulbCount < 1 || bulbCount > MAX_BULBS) {
    throw new RangeError("layoutFor: bulbCount must be an integer from 1 to 3, got " + String(bulbCount));
  }
  if (!Number.isInteger(options.idealLines) || options.idealLines < 1) {
    throw new RangeError("layoutFor: idealLines must be an integer of at least 1, got " + String(options.idealLines));
  }
  const parallel = arrangement === "parallel";
  const top = parallel ? PARALLEL_TOP : SERIES_TOP;
  const xs: number[] = [];
  for (let i = 0; i < bulbCount; i += 1) {
    xs.push(parallel ? 160 + 60 * i : LEFT + ((i + 1) * (RIGHT - LEFT)) / (bulbCount + 1));
  }
  const lastX = xs[xs.length - 1] as number;
  const bx = parallel ? 100 : 160;
  const by = BOTTOM;

  const idealLines: LabelSpot[] = [];
  for (let i = 0; i < options.idealLines; i += 1) {
    idealLines.push({ x: bx, y: IDEAL_Y + i * LINE_STEP, anchor: "middle" });
  }
  const battery = {
    x: bx - BATTERY_HALF,
    y: by - BATTERY_HALF,
    width: 2 * BATTERY_HALF,
    height: 2 * BATTERY_HALF,
    plus: {
      h: seg(bx - 15, by, bx - 5, by),
      v: seg(bx - 10, by - 5, bx - 10, by + 5),
    },
    minus: seg(bx + 5, by, bx + 15, by),
    voltage: { x: bx, y: VOLTAGE_Y, anchor: "middle" as const },
    idealLines,
  };

  const ammeter = parallel
    ? {
        cx: LEFT,
        cy: 90,
        r: AMMETER_R,
        symbol: { x: LEFT, y: 96.5, anchor: "middle" as const },
        reading: { x: LEFT + 19, y: 96.5, anchor: "start" as const },
      }
    : {
        cx: RIGHT,
        cy: 122,
        r: AMMETER_R,
        symbol: { x: RIGHT, y: 128.5, anchor: "middle" as const },
        reading: { x: RIGHT - 20, y: 128.5, anchor: "end" as const },
      };

  const wireSegments: Segment[] = [];
  if (parallel) {
    wireSegments.push(seg(bx - BATTERY_HALF, by, LEFT, by));
    if (options.ammeter) {
      wireSegments.push(seg(LEFT, by, LEFT, ammeter.cy + AMMETER_R));
      wireSegments.push(seg(LEFT, ammeter.cy - AMMETER_R, LEFT, top));
    } else {
      wireSegments.push(seg(LEFT, by, LEFT, top));
    }
    wireSegments.push(seg(LEFT, top, lastX, top));
    wireSegments.push(seg(bx + BATTERY_HALF, by, lastX, by));
    for (const x of xs) wireSegments.push(seg(x, top, x, by));
  } else {
    wireSegments.push(seg(bx - BATTERY_HALF, by, LEFT, by));
    wireSegments.push(seg(LEFT, by, LEFT, top));
    wireSegments.push(seg(LEFT, top, RIGHT, top));
    if (options.ammeter) {
      wireSegments.push(seg(RIGHT, top, RIGHT, ammeter.cy - AMMETER_R));
      wireSegments.push(seg(RIGHT, ammeter.cy + AMMETER_R, RIGHT, by));
    } else {
      wireSegments.push(seg(RIGHT, top, RIGHT, by));
    }
    wireSegments.push(seg(RIGHT, by, bx + BATTERY_HALF, by));
  }

  const bulbs = xs.map((x) =>
    parallel
      ? bulbAt(x, PARALLEL_BULB_Y, { x, y: PARALLEL_TOP - 12, anchor: "middle" })
      : bulbAt(x, SERIES_TOP, { x, y: SERIES_TOP + 58, anchor: "middle" }),
  );
  return {
    width: WIDTH,
    height: BASE_HEIGHT + LINE_STEP * (options.idealLines - 1),
    wireSegments,
    wires: wireSegments.map(toPath),
    battery,
    ammeter,
    bulbs,
  };
}
