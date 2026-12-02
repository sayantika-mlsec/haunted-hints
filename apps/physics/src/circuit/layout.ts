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
  /** Radii of the two lit halos, inner then outer. Both larger than glowR. */
  haloR: [number, number];
  /** Radii of the two halos for a bright bulb, inner then outer. Both larger than brightGlowR. */
  brightHaloR: [number, number];
  base: { x: number; y: number; width: number; height: number };
  /** The short neck between the glass and the screw base, as one closed path. */
  neck: string;
  /** The highlight arc on the glass. */
  highlight: string;
  /** The two support wires from the base up to the filament ends. */
  supports: [string, string];
  /** The two ridges across the screw base. */
  ridges: [string, string];
  /** The dark tip under the screw base. */
  tip: string;
  /** Coiled filament as one path. */
  filament: string;
  /** The two halves of a broken filament. */
  filamentHalves: [string, string];
  rays: RayGeometry[];
  outerRays: RayGeometry[];
  label: LabelSpot;
  /** Where the visible bulb name goes, one line above `label`, or `null` for a bulb with no name. */
  name: LabelSpot | null;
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
  /** True when the bulbs carry a visible name above the resistance label. Leaves a circuit without names unchanged. */
  named?: boolean;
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
    /** Four plates, long, short, long, short. */
    plates: Segment[];
    plus: { h: Segment; v: Segment };
    minus: Segment;
    voltage: LabelSpot;
    idealLines: LabelSpot[];
  };
  ammeter: { cx: number; cy: number; r: number; symbol: LabelSpot; reading: LabelSpot };
  bulbs: BulbGeometry[];
}


const WIDTH = 640;
const BASE_HEIGHT = 420;
const LINE_STEP = 44;
const LEFT = 60;
const RIGHT = 580;
const BOTTOM = 250;
const SERIES_TOP = 80;
const PARALLEL_TOP = 64;
const GLASS_R = 30;
/** Lit glow radius (Requirement 101.3). */
const GLOW_R = 46;
/** Bright glow radius (Requirement 101.3). */
const BRIGHT_GLOW_R = 56;
/** Halo radii, inner then outer. The widest, 76, stays inside the 640 by 420 drawing. */
const HALO_R: [number, number] = [54, 62];
const BRIGHT_HALO_R: [number, number] = [66, 76];
/** The screw base starts this far below the glass bottom, so a short neck fits between. */
const NECK_LEN = 4;
const AMMETER_R = 24;
const BASE_W = 16;
const BASE_H = 10;
/** The dark tip is 4 units tall under the base. */
const TIP_H = 4;
/** Half the width of the battery body: the outer plates sit at 21 with a 3-unit stroke, so 22.5. */
const BATTERY_HALF = 22.5;
/** Plate offsets from the battery centre, with their half heights: long, short, long, short. */
const PLATE_OFFSETS = [-21, -7, 7, 21];
const PLATE_HALF_HEIGHTS = [22, 12, 22, 12];
const BODY_ABOVE = 46;
const BODY_BELOW = 30;
/** Baseline of the voltage label below the battery body: 30 + 34. */
const VOLTAGE_DROP = 64;
const MAX_BULBS = 3;
const SERIES_BATTERY_X = 320;
const SERIES_AMMETER_X = 470;
const PARALLEL_BATTERY_X = 170;
const PARALLEL_AMMETER_X = 270;
const PARALLEL_FIRST_X = 350;
const PARALLEL_STEP = 105;
/** Named circuits: every drawing unit below is for the widest text (32-unit label, Bengali "দ্বিতীয় বাল্ব" about 206 wide). */
/** Baseline gap between the name line and the resistance line: 24 above the baseline + 7 below + 5 spare. */
const NAME_LINE = 36;
/**
 * Named circuit: the bottom wire (battery, ammeter) moves down by this much. In a parallel circuit the top
 * wire moves too, so the name line fits above it. In a series or single circuit the two label lines then
 * end above the battery body instead of touching it.
 */
const NAMED_DROP = 44;
/** Named series or single circuit: the name baseline clears the lit halo (80 + 62 = 142) with a 24-unit ascent. */
const NAMED_SERIES_NAME_Y = SERIES_TOP + 88;
/** Named series circuit with two bulbs: far enough apart that two 206-wide names leave a gap, and clear of the side wires. */
const NAMED_SERIES_XS = [190, 450];
/** Named parallel circuit: first branch just right of the ammeter, second far enough for two 206-wide names inside 640. */
const NAMED_PARALLEL_XS = [305, 520];
const NAMED_PARALLEL_BATTERY_X = 145;
const NAMED_PARALLEL_AMMETER_X = 245;
/** Baseline of the reading below the ammeter circle: 24 + 34. */
const READING_DROP = AMMETER_R + 34;
/** The letter A sits 10.5 below the circle centre, so a 32-unit capital looks centred. */
const SYMBOL_DROP = 10.5;

function diagonalRays(cx: number, cy: number, near: number, far: number): RayGeometry[] {
  return [
    { x1: cx - near, y1: cy - near, x2: cx - far, y2: cy - far },
    { x1: cx + near, y1: cy - near, x2: cx + far, y2: cy - far },
    { x1: cx - near, y1: cy + near, x2: cx - far, y2: cy + far },
    { x1: cx + near, y1: cy + near, x2: cx + far, y2: cy + far },
  ];
}

function bulbAt(cx: number, cy: number, label: LabelSpot, name: LabelSpot | null): BulbGeometry {
  const left = cx - 12;
  const right = cx + 12;
  const low = cy + 4;
  const high = cy - 6;
  const baseTop = cy + GLASS_R + NECK_LEN;
  const baseBottom = baseTop + BASE_H;
  const neckTop = cy + GLASS_R - 3;
  return {
    cx,
    cy,
    r: GLASS_R,
    glowR: GLOW_R,
    brightGlowR: BRIGHT_GLOW_R,
    haloR: HALO_R,
    brightHaloR: BRIGHT_HALO_R,
    base: { x: cx - BASE_W / 2, y: baseTop, width: BASE_W, height: BASE_H },
    neck:
      "M " + (cx - 9) + " " + neckTop + " L " + (cx - 8) + " " + baseTop +
      " L " + (cx + 8) + " " + baseTop + " L " + (cx + 9) + " " + neckTop + " Z",
    highlight: "M " + (cx - 21) + " " + (cy - 6) + " A 22 22 0 0 1 " + (cx - 9) + " " + (cy - 20),
    supports: [
      "M " + left + " " + low + " L " + (cx - 5) + " " + neckTop,
      "M " + right + " " + low + " L " + (cx + 5) + " " + neckTop,
    ],
    ridges: [
      "M " + (cx - BASE_W / 2) + " " + (baseTop + 3.5) + " L " + (cx + BASE_W / 2) + " " + (baseTop + 3.5),
      "M " + (cx - BASE_W / 2) + " " + (baseTop + 7) + " L " + (cx + BASE_W / 2) + " " + (baseTop + 7),
    ],
    tip:
      "M " + (cx - 4) + " " + baseBottom + " L " + (cx - 3) + " " + (baseBottom + TIP_H) +
      " L " + (cx + 3) + " " + (baseBottom + TIP_H) + " L " + (cx + 4) + " " + baseBottom + " Z",
    filament:
      "M " + left + " " + low + " L " + (cx - 8) + " " + high + " L " + (cx - 4) + " " + low +
      " L " + cx + " " + high + " L " + (cx + 4) + " " + low + " L " + (cx + 8) + " " + high +
      " L " + right + " " + low,
    filamentHalves: [
      "M " + left + " " + low + " L " + (cx - 8) + " " + high + " L " + (cx - 4) + " " + low +
        " L " + (cx - 2) + " " + (cy - 1),
      "M " + (cx + 2) + " " + (cy - 1) + " L " + (cx + 4) + " " + low + " L " + (cx + 8) + " " + high +
        " L " + right + " " + low,
    ],
    rays: diagonalRays(cx, cy, 22, 30),
    outerRays: diagonalRays(cx, cy, 36, 42),
    label,
    name,
  };
}

function seg(x1: number, y1: number, x2: number, y2: number): Segment {
  return { x1, y1, x2, y2 };
}

function toPath(s: Segment): string {
  return "M " + s.x1 + " " + s.y1 + " L " + s.x2 + " " + s.y2;
}

/**
 * Pure geometry for a circuit drawing, in drawing units (viewBox 640 wide,
 * 420 high plus 44 for each ideal-label line after the first). A `single`
 * circuit is laid out like a `series` one. The battery and the ammeter sit on the
 * bottom wire. The battery has its two labels in a column below it, and the
 * ammeter has its reading below it. Throws for a bulb count outside 1 to 3.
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
  const named = options.named === true;
  const drop = named ? NAMED_DROP : 0;
  const top = (parallel ? PARALLEL_TOP + drop : SERIES_TOP);
  const xs: number[] = [];
  for (let i = 0; i < bulbCount; i += 1) {
    let x = parallel ? PARALLEL_FIRST_X + PARALLEL_STEP * i : LEFT + ((i + 1) * (RIGHT - LEFT)) / (bulbCount + 1);
    if (named && bulbCount === 2) {
      const fixed = (parallel ? NAMED_PARALLEL_XS : NAMED_SERIES_XS)[i];
      if (fixed !== undefined) x = fixed;
    }
    xs.push(x);
  }
  const lastX = xs[xs.length - 1] as number;
  const useNamedPositions = named && parallel && bulbCount === 2;
  const bx = parallel ? (useNamedPositions ? NAMED_PARALLEL_BATTERY_X : PARALLEL_BATTERY_X) : SERIES_BATTERY_X;
  const by = BOTTOM + drop;

  const idealLines: LabelSpot[] = [];
  for (let i = 0; i < options.idealLines; i += 1) {
    idealLines.push({ x: bx, y: by + VOLTAGE_DROP + LINE_STEP * (i + 1), anchor: "middle" });
  }
  const battery = {
    x: bx - BATTERY_HALF,
    y: by - BODY_ABOVE,
    width: 2 * BATTERY_HALF,
    height: BODY_ABOVE + BODY_BELOW,
    plates: PLATE_OFFSETS.map((dx, i) => seg(bx + dx, by - (PLATE_HALF_HEIGHTS[i] as number), bx + dx, by + (PLATE_HALF_HEIGHTS[i] as number))),
    plus: {
      h: seg(bx - 22, by - 34, bx - 14, by - 34),
      v: seg(bx - 18, by - 38, bx - 18, by - 30),
    },
    minus: seg(bx + 14, by - 34, bx + 22, by - 34),
    voltage: { x: bx, y: by + VOLTAGE_DROP, anchor: "middle" as const },
    idealLines,
  };

  // The ammeter sits on the bottom wire, so its reading can go straight below it.
  const acx = parallel ? (useNamedPositions ? NAMED_PARALLEL_AMMETER_X : PARALLEL_AMMETER_X) : SERIES_AMMETER_X;
  const ammeter = {
    cx: acx,
    cy: by,
    r: AMMETER_R,
    symbol: { x: acx, y: by + SYMBOL_DROP, anchor: "middle" as const },
    reading: { x: acx, y: by + READING_DROP, anchor: "middle" as const },
  };

  const wireSegments: Segment[] = [];
  const left = bx - BATTERY_HALF;
  const right = bx + BATTERY_HALF;
  if (parallel) {
    wireSegments.push(seg(left, by, LEFT, by));
    wireSegments.push(seg(LEFT, by, LEFT, top));
    wireSegments.push(seg(LEFT, top, lastX, top));
    if (options.ammeter) {
      wireSegments.push(seg(right, by, acx - AMMETER_R, by));
      wireSegments.push(seg(acx + AMMETER_R, by, lastX, by));
    } else {
      wireSegments.push(seg(right, by, lastX, by));
    }
    for (const x of xs) wireSegments.push(seg(x, top, x, by));
  } else {
    wireSegments.push(seg(left, by, LEFT, by));
    wireSegments.push(seg(LEFT, by, LEFT, top));
    wireSegments.push(seg(LEFT, top, RIGHT, top));
    wireSegments.push(seg(RIGHT, top, RIGHT, by));
    if (options.ammeter) {
      wireSegments.push(seg(RIGHT, by, acx + AMMETER_R, by));
      wireSegments.push(seg(acx - AMMETER_R, by, right, by));
    } else {
      wireSegments.push(seg(RIGHT, by, right, by));
    }
  }

  const bulbs = xs.map((x) => {
    if (parallel) {
      const labelY = top - 20;
      return bulbAt(
        x,
        (top + by) / 2,
        { x, y: labelY, anchor: "middle" },
        named ? { x, y: labelY - NAME_LINE, anchor: "middle" } : null,
      );
    }
    if (named) {
      return bulbAt(
        x,
        SERIES_TOP,
        { x, y: NAMED_SERIES_NAME_Y + NAME_LINE, anchor: "middle" },
        { x, y: NAMED_SERIES_NAME_Y, anchor: "middle" },
      );
    }
    return bulbAt(x, SERIES_TOP, { x, y: SERIES_TOP + 80, anchor: "middle" }, null);
  });
  return {
    width: WIDTH,
    height: BASE_HEIGHT + drop + LINE_STEP * (options.idealLines - 1),
    wireSegments,
    wires: wireSegments.map(toPath),
    battery,
    ammeter,
    bulbs,
  };
}
