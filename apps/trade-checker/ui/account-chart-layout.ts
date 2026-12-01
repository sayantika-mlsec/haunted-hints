// Pure layout geometry for the Account_Chart (Requirement 154). No React, no DOM, no Math call, no rounding:
// every coordinate is the exact result of the formulas below.
//
// x(trade) = SIDE + trade / tradesPerRun x (WIDTH - 2 x SIDE).
// The vertical scale runs over the smallest and the largest of every plotted low, middle and high value and the start value.
// y(value) = BOTTOM - level x (BOTTOM - TOP), with level = (value - min) / span. A larger value has a smaller y.
// When span is 0 every value is the same, and each line and the band sit at level one half: the vertical middle.
import type { AccountBandPoint } from "../src/simulator/accounts";

/** The drawing box of the Account_Chart: its own, not the Price_Chart's and not the histogram's. */
export const WIDTH = 320;
export const HEIGHT = 190;
export const SIDE = 16;
/** Top and bottom of the plot box. The labels sit above the plot, and the trade labels sit under it. */
export const TOP = 24;
export const BOTTOM = 150;
/** Baseline of the two trade labels, under the plot box. */
export const TRADE_LABEL_Y = 172;
/** Gap between a line and the label written above it. */
export const LABEL_GAP = 6;

export const VIEW_BOX = `0 0 ${String(WIDTH)} ${String(HEIGHT)}`;

export interface PlotPoint {
  readonly x: number;
  /** y of the 5th percentile line. */
  readonly low: number;
  /** y of the 50th percentile line. */
  readonly middle: number;
  /** y of the 95th percentile line. */
  readonly high: number;
}

export interface AccountLayout {
  readonly points: readonly PlotPoint[];
  /** y of the dashed line at the starting account value. */
  readonly startY: number;
  readonly min: number;
  readonly max: number;
}

/** True for a finite number. x - x is 0 for finite x, and NaN for NaN or an infinity. */
function isFiniteNumber(x: number): boolean {
  return typeof x === "number" && x - x === 0;
}

/** Position of a value between the smallest (0) and the largest (1). A flat range gives one half, with no division. */
function levelOf(value: number, min: number, span: number): number {
  return span === 0 ? 0.5 : (value - min) / span;
}

/** x of a trade. Needs tradesPerRun above 0, which layoutAccount checks. */
export function xOf(trade: number, tradesPerRun: number): number {
  return SIDE + (trade / tradesPerRun) * (WIDTH - 2 * SIDE);
}

/**
 * Coordinates for the band, the middle line and the start line, or null when the data cannot be drawn:
 * no sampled trade, a trades per run that is not above 0, or a value that is not a finite number.
 */
export function layoutAccount(
  band: readonly AccountBandPoint[],
  account: number,
  tradesPerRun: number,
): AccountLayout | null {
  if (band.length === 0 || !isFiniteNumber(tradesPerRun) || !(tradesPerRun > 0) || !isFiniteNumber(account)) return null;
  let min = account;
  let max = account;
  for (const point of band) {
    if (!isFiniteNumber(point.trade) || !isFiniteNumber(point.low) || !isFiniteNumber(point.middle) || !isFiniteNumber(point.high)) {
      return null;
    }
    for (const value of [point.low, point.middle, point.high]) {
      if (value < min) min = value;
      if (value > max) max = value;
    }
  }
  const span = max - min;
  const yOf = (value: number): number => BOTTOM - levelOf(value, min, span) * (BOTTOM - TOP);
  return {
    points: band.map((point) => ({
      x: xOf(point.trade, tradesPerRun),
      low: yOf(point.low),
      middle: yOf(point.middle),
      high: yOf(point.high),
    })),
    startY: yOf(account),
    min,
    max,
  };
}

/** Outline of the shaded band: along the low line from left to right, then back along the high line. */
export function bandPath(points: readonly PlotPoint[]): string {
  const forward = points.map((point, index) => `${index === 0 ? "M" : "L"} ${String(point.x)} ${String(point.low)}`);
  const back = points.map((point) => `L ${String(point.x)} ${String(point.high)}`).reverse();
  return [...forward, ...back, "Z"].join(" ");
}

/** Estimated width of one label character and height of a label line, in drawing units. Sized for the largest text (11px). */
export const LABEL_CHAR_WIDTH = 6;
export const LABEL_HEIGHT = 11;
/** Baseline of the label of the lowest value: just under the bottom of the plot box, above the trade labels. */
export const LOWEST_LABEL_Y = BOTTOM + 10;

/** One placed label: its baseline and the box the text covers. */
export interface LabelSpot {
  readonly y: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface LabelSpots {
  readonly start: LabelSpot;
  readonly middle: LabelSpot;
}

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** True when the segment from (x1, y1) to (x2, y2) passes through the box. */
function segmentHitsBox(x1: number, y1: number, x2: number, y2: number, box: Box): boolean {
  const lo = x1 < x2 ? x1 : x2;
  const hi = x1 < x2 ? x2 : x1;
  if (hi < box.left || lo > box.right) return false;
  const yAt = (x: number): number => (x2 === x1 ? y1 : y1 + ((y2 - y1) * (x - x1)) / (x2 - x1));
  const from = lo > box.left ? lo : box.left;
  const to = hi < box.right ? hi : box.right;
  const ya = yAt(from);
  const yb = yAt(to);
  const yLow = ya < yb ? ya : yb;
  const yHigh = ya < yb ? yb : ya;
  return yHigh >= box.top && yLow <= box.bottom;
}

function overlaps(a: Box, b: Box): boolean {
  return a.left <= b.right && b.left <= a.right && a.top <= b.bottom && b.top <= a.bottom;
}

function boxOf(left: number, right: number, baseline: number): Box {
  return { left, right, top: baseline - LABEL_HEIGHT, bottom: baseline };
}

/**
 * Places the start label and the middle label clear of the dashed line and the middle line.
 * Each label tries the side away from the line it names first (above for the start label when the middle line ends
 * above it, and the other way round), then the other side. A side is used when its box stays inside the drawing
 * from the top edge to the bottom of the plot, and crosses neither line nor the label placed before it.
 * With no side free, the first choice is used.
 * startChars and middleChars are the lengths of the two label texts. The start label starts at the left edge and
 * the middle label ends at the right edge.
 */
export function placeLabels(layout: AccountLayout, startChars: number, middleChars: number, lowestChars = 0): LabelSpots {
  const points = layout.points;
  const lastMiddle = points[points.length - 1].middle;
  const hitsMiddleLine = (box: Box): boolean => {
    for (let i = 1; i < points.length; i += 1) {
      if (segmentHitsBox(points[i - 1].x, points[i - 1].middle, points[i].x, points[i].middle, box)) return true;
    }
    return points.length === 1 && segmentHitsBox(SIDE, points[0].middle, WIDTH - SIDE, points[0].middle, box);
  };
  const hitsStartLine = (box: Box): boolean => layout.startY >= box.top && layout.startY <= box.bottom;
  // A lowest value of zero is drawn as a thin line along the bottom of the plot.
  const hitsZeroLine = (box: Box): boolean => layout.min === 0 && BOTTOM >= box.top && BOTTOM <= box.bottom;
  const inside = (box: Box): boolean => box.top >= 0 && box.bottom <= BOTTOM;
  const isClear = (box: Box, avoid: readonly Box[]): boolean =>
    inside(box) && !hitsMiddleLine(box) && !hitsStartLine(box) && !hitsZeroLine(box) && !avoid.some((other) => overlaps(box, other));
  const choose = (
    left: number,
    right: number,
    anchorY: number,
    aboveFirst: boolean,
    avoid: readonly Box[],
    climb: boolean,
  ): LabelSpot => {
    const above = anchorY - LABEL_GAP;
    const below = anchorY + LABEL_GAP + LABEL_HEIGHT;
    const order = aboveFirst ? [above, below] : [below, above];
    for (const baseline of order) {
      const box = boxOf(left, right, baseline);
      if (isClear(box, avoid)) return { y: baseline, ...box };
    }
    if (climb) {
      // Both sides are blocked: move up one unit at a time, the right edge fixed, until the box is clear.
      // The drawing ends at the top edge, so the climb ends there.
      for (let baseline = above - 1; baseline - LABEL_HEIGHT >= 0; baseline -= 1) {
        const box = boxOf(left, right, baseline);
        if (isClear(box, avoid)) return { y: baseline, ...box };
      }
    }
    return { y: order[0], ...boxOf(left, right, order[0]) };
  };
  // The label of the lowest value sits under the plot at the left edge. The other labels keep off it.
  const lowest: Box[] =
    lowestChars > 0 ? [{ left: SIDE, right: SIDE + lowestChars * LABEL_CHAR_WIDTH, top: LOWEST_LABEL_Y - LABEL_HEIGHT, bottom: LOWEST_LABEL_Y }] : [];
  // The start label goes on the side the middle line does not end on.
  const start = choose(SIDE, SIDE + startChars * LABEL_CHAR_WIDTH, layout.startY, lastMiddle >= layout.startY, lowest, false);
  // The middle label goes on the side of its line end that faces away from the dashed line. It stays right aligned.
  const middle = choose(
    WIDTH - SIDE - middleChars * LABEL_CHAR_WIDTH,
    WIDTH - SIDE,
    lastMiddle,
    lastMiddle <= layout.startY,
    [start, ...lowest],
    true,
  );
  return { start, middle };
}

/** The points attribute of the middle line. */
export function middlePoints(points: readonly PlotPoint[]): string {
  return points.map((point) => `${String(point.x)},${String(point.middle)}`).join(" ");
}
