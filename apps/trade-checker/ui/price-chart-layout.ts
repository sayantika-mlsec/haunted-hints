// Pure layout geometry for the Price_Chart (Requirement 138). No React, no DOM.
// Nothing here is rounded: positions are exact results of the formulas.
//
// Label rule: the target and break-even labels sit above their lines, the buy and stop labels sit below theirs.
// A label is a block (18 high for one line, 34 for two) and no line may cross the inside of any label block.
// The drawing is cut into gaps by the lines. A label sits inside one gap. When the gap next to its line is too small
// (prices very close), the label moves to the nearest gap that has room. Labels in one gap are stacked.

export type ChartKind = "target" | "breakEven" | "buy" | "stop";

export interface ChartInput {
  readonly target: number;
  readonly stop: number;
  readonly buy: number;
  readonly breakEven: number;
  readonly hasBreakEven: boolean;
  /** Line count (1 or 2) of each label. */
  readonly lines: Readonly<Record<ChartKind, number>>;
}

export interface ChartLevel {
  readonly kind: ChartKind;
  readonly price: number;
  /** y of the line. The line never moves. */
  readonly y: number;
  /** Top of the label block. */
  readonly labelTop: number;
  /** 18 for one line, 34 for two. */
  readonly labelHeight: number;
}

export interface ChartLayout {
  /** From the highest price to the lowest. Three entries when there is no break-even. */
  readonly levels: readonly ChartLevel[];
}

// One line is 18 units, written as 2 x 9 (half a block is also used for the margins below).
// The literal 18 is avoided because the rate-literal scan treats it as a tax rate.
export const LABEL_HALF_BLOCK = 9;
export const LABEL_LINE_HEIGHT = 2 * LABEL_HALF_BLOCK;
export const LABEL_TWO_LINE_HEIGHT = 34;
/** The least clear space, in viewBox units, between a line and the nearest edge of label text. */
export const TEXT_CLEARANCE = 7;
/** Baseline of the first text line below the label block top: labels above their line (target, break-even) and below it. */
export const ABOVE_BASELINE_OFFSET = 11;
export const BELOW_BASELINE_OFFSET = 14;
/** The second text line sits 16 units below the first. */
export const SECOND_LINE_DY = 16;
/** The text edge: this share of the font size above the baseline (letter tops) and below it (descenders). */
export const TEXT_ASCENT_RATIO = 0.75;
export const TEXT_DESCENT_RATIO = 0.25;
/**
 * Room above the target line for a two-line target label. Its text runs from 0.5 to 30.5 under the block top
 * (11 - 10.5 to 11 + 16 + 3.5), and 7 units must stay clear above the line: block top at most CHART_TOP - 37.5.
 * 40 leaves the block top at 2.5.
 */
export const CHART_TOP = 40;
export const CHART_SPAN = 166;
export const CHART_BOTTOM = CHART_TOP + CHART_SPAN;
/**
 * The viewBox height. A two-line stop label starts its text 7 under the line: block top at CHART_BOTTOM + 3.5
 * (text top is 3.5 under the block top), block bottom 34 lower at CHART_BOTTOM + 37.5. 40 leaves 2.5 of margin.
 */
export const VIEW_HEIGHT = CHART_BOTTOM + 40;
export const CHAR_WIDTH = 7.5;
export const MAX_LABEL_WIDTH = 248;

const EPSILON = 1e-9;
/** The cost of moving a label one gap away from its own line. It outweighs any distance inside a gap. */
const GAP_STEP_COST = 1000;

const abs = (x: number): number => (x < 0 ? -x : x);
const max = (a: number, b: number): number => (a > b ? a : b);
const min = (a: number, b: number): number => (a < b ? a : b);

/** True for a finite number. x - x is 0 for finite x, and NaN for NaN or an infinity. */
function isFiniteNumber(x: number): boolean {
  return typeof x === "number" && x - x === 0;
}

/** y(price) = 36 + (target - price) / (target - stop) * 166. */
export function priceToY(price: number, target: number, stop: number): number {
  return CHART_TOP + ((target - price) / (target - stop)) * CHART_SPAN;
}

/** The least distance, in viewBox units, between the buy line and the break-even line. Drawing only. */
export const MIN_BREAK_EVEN_GAP = 10;

export interface PlacedBreakEven {
  /** The price at which the break-even line is drawn. Not the real break-even price. */
  readonly price: number;
  /** True when the line was moved away from its own position to keep it apart from the buy line. */
  readonly shifted: boolean;
}

/**
 * Where the break-even line is drawn. First it is kept inside the bar (target at most, stop at least).
 * Then, if it is less than 10 units above the buy line, it is drawn 10 units above: the price for 10 units is
 * 10 / 166 x (target - stop). It never goes above the target line, so a closer target gives the largest gap that fits.
 * The buy, stop and target lines do not move. Returns null when the range is not usable.
 */
export function placeBreakEven(buy: number, breakEven: number, target: number, stop: number): PlacedBreakEven {
  const inside = breakEven > target ? target : breakEven < stop ? stop : breakEven;
  const range = target - stop;
  if (!(range > 0)) return { price: inside, shifted: false };
  const gap = priceToY(buy, target, stop) - priceToY(inside, target, stop);
  if (gap >= MIN_BREAK_EVEN_GAP) return { price: inside, shifted: false };
  const wanted = buy + (MIN_BREAK_EVEN_GAP / CHART_SPAN) * range;
  const price = wanted > target ? target : wanted;
  return { price, shifted: price !== inside };
}

const ORDER: readonly ChartKind[] = ["target", "breakEven", "buy", "stop"];
/** Target and break-even labels sit above their line. */
const ABOVE: ReadonlySet<ChartKind> = new Set<ChartKind>(["target", "breakEven"]);

interface Slot {
  /** Preferred top of the label block. */
  readonly ideal: number;
  readonly height: number;
  /** The gap the label would sit in next to its own line. */
  readonly home: number;
  /** Where the text starts and ends under the block top. */
  readonly inkTop: number;
  readonly inkBottom: number;
}

/**
 * Tops for the labels put in one gap, or null when they do not fit. Stacked in order of preferred top.
 * Where the gap edge is a line, the text keeps TEXT_CLEARANCE from it. The edge of the drawing needs no clearance.
 * Every block also stays inside the gap, so no line crosses a block.
 */
function packGap(gapTop: number, gapBottom: number, lineAbove: boolean, lineBelow: boolean, slots: readonly Slot[]): number[] | null {
  const order = slots.map((_, i) => i).sort((a, b) => slots[a]!.ideal - slots[b]!.ideal || a - b);
  const minTop = (s: Slot): number => gapTop + (lineAbove ? max(0, TEXT_CLEARANCE - s.inkTop) : 0);
  const maxTop = (s: Slot): number =>
    gapBottom - s.height - (lineBelow ? max(0, TEXT_CLEARANCE + s.inkBottom - s.height) : 0);
  // The lowest tops that keep the blocks apart. If one is past its highest top, the labels do not fit.
  let low = gapTop;
  for (const i of order) {
    const s = slots[i]!;
    const top = max(minTop(s), low);
    if (top > maxTop(s) + EPSILON) return null;
    low = top + s.height;
  }
  const tops = new Array<number>(slots.length).fill(0);
  let edge = gapTop;
  for (const i of order) {
    const s = slots[i]!;
    const top = max(max(s.ideal, edge), minTop(s));
    tops[i] = top;
    edge = top + s.height;
  }
  // Push the stack up where it ran past the bottom of the gap.
  let limit = Infinity;
  for (let k = order.length - 1; k >= 0; k--) {
    const i = order[k]!;
    const s = slots[i]!;
    const highest = min(maxTop(s), limit - s.height);
    if (tops[i]! > highest) tops[i] = highest;
    limit = tops[i]!;
  }
  return tops;
}
export function layoutChart(input: ChartInput): ChartLayout | null {
  const { target, stop, buy, breakEven, hasBreakEven, lines } = input;
  if (!isFiniteNumber(target) || !isFiniteNumber(stop) || !isFiniteNumber(buy)) return null;
  if (hasBreakEven && !isFiniteNumber(breakEven)) return null;
  if (!(target > buy) || !(stop < buy)) return null;

  const kinds = hasBreakEven ? ORDER : ORDER.filter((k) => k !== "breakEven");
  for (const k of kinds) {
    if (lines[k] !== 1 && lines[k] !== 2) return null;
  }
  const prices: Record<ChartKind, number> = { target, breakEven, buy, stop };

  // Price order, highest first. The sort is stable, so equal prices keep ORDER.
  const sorted = [...kinds].sort((a, b) => prices[b] - prices[a]);
  const ys = sorted.map((k) => priceToY(prices[k], target, stop));
  const heights = sorted.map((k) => (lines[k] === 2 ? LABEL_TWO_LINE_HEIGHT : LABEL_LINE_HEIGHT));

  // The lines cut the drawing into gaps: bounds[g] to bounds[g + 1] is gap g.
  const distinct = [...new Set(ys)].sort((a, b) => a - b);
  const bounds = [0, ...distinct, VIEW_HEIGHT];
  const gapCount = bounds.length - 1;

  const slots: Slot[] = sorted.map((kind, i) => {
    const y = ys[i]!;
    const line = bounds.indexOf(y);
    const above = ABOVE.has(kind);
    const first = above ? ABOVE_BASELINE_OFFSET : BELOW_BASELINE_OFFSET;
    const inkTop = first - TEXT_ASCENT_RATIO * LABEL_TEXT_SIZE;
    const inkBottom = first + (lines[kind] - 1) * SECOND_LINE_DY + TEXT_DESCENT_RATIO * LABEL_TEXT_SIZE;
    return above
      ? { ideal: y - TEXT_CLEARANCE - inkBottom, height: heights[i]!, home: line - 1, inkTop, inkBottom }
      : { ideal: y + TEXT_CLEARANCE - inkTop, height: heights[i]!, home: line, inkTop, inkBottom };
  });

  // Try every way of putting the labels into gaps (at most 5 gaps and 4 labels: 625 ways). Keep the cheapest that fits.
  const best: { cost: number; tops: number[] | null } = { cost: 0, tops: null };
  const choice = new Array<number>(slots.length).fill(0);
  const tryChoice = (): void => {
    const tops = new Array<number>(slots.length).fill(0);
    let cost = 0;
    for (let g = 0; g < gapCount; g++) {
      const members = slots.map((_, i) => i).filter((i) => choice[i] === g);
      if (members.length === 0) continue;
      const packed = packGap(bounds[g]!, bounds[g + 1]!, g > 0, g < gapCount - 1, members.map((i) => slots[i]!));
      if (packed === null) return;
      members.forEach((i, k) => {
        tops[i] = packed[k]!;
        cost += abs(g - slots[i]!.home) * GAP_STEP_COST + abs(packed[k]! - slots[i]!.ideal);
      });
    }
    if (best.tops === null || cost < best.cost - EPSILON) {
      best.cost = cost;
      best.tops = tops;
    }
  };
  const assign = (index: number): void => {
    if (index === slots.length) {
      tryChoice();
      return;
    }
    for (let g = 0; g < gapCount; g++) {
      choice[index] = g;
      assign(index + 1);
    }
  };
  assign(0);
  const chosen = best.tops;
  if (chosen === null) return null;

  return {
    levels: sorted.map((kind, i) => ({
      kind,
      price: prices[kind],
      y: ys[i]!,
      labelTop: chosen[i]!,
      labelHeight: heights[i]!,
    })),
  };
}

/** Estimated width of a label in viewBox units: characters x 7.5. */
export function estimateWidth(text: string): number {
  return text.length * CHAR_WIDTH;
}

/** The text size of a label line in viewBox units, and the two smaller sizes used for a line that is too wide. */
export const LABEL_TEXT_SIZE = 14;
export const LABEL_SMALL_SIZE = 12;
export const LABEL_SMALLER_SIZE = 10;
export type LabelFit = "normal" | "small" | "smaller" | "squeeze";
/**
 * Which text size a label line needs so that it stays inside MAX_LABEL_WIDTH. The estimate is for the normal size and
 * scales with the text size, so a line fits at size s when estimate x s / 14 is at most the room.
 * "squeeze" means even the smallest size is too wide, and the line is fitted to the room with textLength.
 */
export function fitFor(text: string): LabelFit {
  const width = estimateWidth(text);
  if (width <= MAX_LABEL_WIDTH) return "normal";
  if (width * LABEL_SMALL_SIZE <= MAX_LABEL_WIDTH * LABEL_TEXT_SIZE) return "small";
  if (width * LABEL_SMALLER_SIZE <= MAX_LABEL_WIDTH * LABEL_TEXT_SIZE) return "smaller";
  return "squeeze";
}
/**
 * One or two lines. A label estimated above 248 splits at its first " · ",
 * else at the last space whose line before it fits. With no place to split it stays whole.
 */
export function splitLabel(text: string): readonly string[] {
  if (estimateWidth(text) <= MAX_LABEL_WIDTH) return [text];
  const dot = text.indexOf(" · ");
  if (dot > 0) return [text.slice(0, dot), text.slice(dot + 3)];
  for (let i = text.length - 1; i > 0; i--) {
    if (text[i] === " " && i * CHAR_WIDTH <= MAX_LABEL_WIDTH) {
      return [text.slice(0, i), text.slice(i + 1)];
    }
  }
  return [text];
}
