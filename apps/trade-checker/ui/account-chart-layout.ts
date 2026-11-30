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

/** The points attribute of the middle line. */
export function middlePoints(points: readonly PlotPoint[]): string {
  return points.map((point) => `${String(point.x)},${String(point.middle)}`).join(" ");
}
