import { useId } from "react";
import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import { fillTemplate } from "../src/learn/templates";
import { LEARN_HIDDEN_KEY } from "../src/learn/keys";
import { summarise } from "../src/simulator/figures";
import type { Formatter } from "./display";
import { HIDDEN_CLASS } from "./hidden-answer";
import { isHistogramHidden } from "./histogram-hidden";

/** The most bars drawn. A wider spread of streak lengths is grouped into at most this many bars. */
export const MAX_BARS = 20;
/** The most tick labels written under the bars. */
export const MAX_TICK_LABELS = 6;

// Drawing space in SVG units. The SVG scales to the width of its box.
const WIDTH = 320;
// The viewBox starts above y = 0 (MIN_Y) to make room for the bad-luck label. The bottom stays at MIN_Y + HEIGHT = 176.
const MIN_Y = -24;
const HEIGHT = 200;
const BAD_LABEL_Y = -6;
const SIDE = 16;
const TOP = 30;
const BASE = 130;
const NOTE_Y = 16;
const TICK_Y = 146;
const AXIS_Y = 168;
/** The widest a bar gets, so a list with one value does not draw a slab. */
const MAX_BAR_WIDTH = 40;
/** Share of each slot taken by its bar, as a fraction. The rest is the gap. */
const BAR_SHARE = 0.7;

export interface StreakBin {
  /** Lowest streak length in the bar. */
  readonly from: number;
  /** Highest streak length in the bar. */
  readonly to: number;
  /** Number of runs whose longest losing streak is in the bar. */
  readonly count: number;
}

/**
 * Groups a streak list into bars from its smallest to its largest value.
 * Each bar spans `width` consecutive lengths, with width the smallest whole number that gives at most `MAX_BARS` bars.
 * The list is assumed to hold whole numbers (what simulateStreaks returns). An empty list gives no bars.
 */
export function binStreaks(list: readonly number[]): StreakBin[] {
  if (list.length === 0) return [];
  let low = list[0];
  let high = list[0];
  for (const value of list) {
    if (value < low) low = value;
    if (value > high) high = value;
  }
  const span = high - low + 1;
  let width = 1;
  while (span > width * MAX_BARS) width += 1;
  const counts: number[] = [];
  for (let start = low; start <= high; start += width) counts.push(0);
  for (const value of list) {
    const offset = value - low;
    counts[(offset - (offset % width)) / width] += 1;
  }
  return counts.map((count, index) => {
    const from = low + index * width;
    const last = from + width - 1;
    return { from, to: last > high ? high : last, count };
  });
}

/** Class of one bar: the most common bar adds the top class, a bar at or above the bad-luck streak adds the bad class. */
function barClass(isTop: boolean, isBad: boolean): string {
  return ["trade-histogram-bar", isTop ? "trade-histogram-bar-top" : "", isBad ? "trade-histogram-bar-bad" : ""]
    .filter(Boolean)
    .join(" ");
}

export interface StreakHistogramProps {
  /** The streak list from simulateStreaks. */
  readonly list: readonly number[];
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

/**
 * Histogram of the longest losing streak in each run, as inline SVG with a text summary of the same data.
 * Every number written goes through fmt. While the median, the 95th percentile or the longest streak is hidden in learning mode, no bar, count or summary is drawn.
 */
export function StreakHistogram({ list, fmt, t }: StreakHistogramProps): ReactNode {
  const summaryId = useId();
  if (list.length === 0) return null;
  const figures = summarise(list);
  // Same signal as the verdict: fmt returns its hidden label instead of the plain number.
  const isHidden = (value: number): boolean => fmt(value, 0) !== displayNumber(value, 0);
  const title = <h3 className="trade-histogram-title">{t("trade.histogram.title")}</h3>;
  if (isHistogramHidden({ median: isHidden(figures.median), high: isHidden(figures.high), longest: isHidden(figures.max) })) {
    return (
      <section className="trade-histogram">
        {title}
        <p className={"trade-histogram-hidden " + HIDDEN_CLASS}>{t(LEARN_HIDDEN_KEY)}</p>
      </section>
    );
  }

  const bins = binStreaks(list);
  const label = (bin: StreakBin): string =>
    bin.from === bin.to
      ? fmt(bin.from, 0)
      : fillTemplate(t("trade.histogram.range"), { from: fmt(bin.from, 0), to: fmt(bin.to, 0) });
  let top = 0;
  for (let index = 1; index < bins.length; index += 1) {
    if (bins[index].count > bins[top].count) top = index;
  }
  const first = bins[0];
  const last = bins[bins.length - 1];
  const runs = fmt(list.length, 0);
  const summary =
    bins.length === 1 && first.from === first.to
      ? fillTemplate(t("trade.histogram.summary-single"), { runs, value: fmt(first.from, 0) })
      : fillTemplate(t("trade.histogram.summary"), {
          runs,
          low: fmt(first.from, 0),
          high: fmt(last.to, 0),
          label: label(bins[top]),
          count: fmt(bins[top].count, 0),
        });

  const slot = (WIDTH - 2 * SIDE) / bins.length;
  const gap = slot * BAR_SHARE;
  const barWidth = gap > MAX_BAR_WIDTH ? MAX_BAR_WIDTH : gap;
  // Every nth label is written, the first one always.
  let every = 1;
  while (bins.length > every * MAX_TICK_LABELS) every += 1;
  const centre = (index: number): number => SIDE + index * slot + slot / 2;
  const topCount = bins[top].count;
  const noteX = centre(top);
  const noteSide = noteX < WIDTH / 4 ? "start" : noteX > (WIDTH * 3) / 4 ? "end" : "middle";
  const noteAt = noteSide === "start" ? noteX - barWidth / 2 : noteSide === "end" ? noteX + barWidth / 2 : noteX;
  // The bad-luck label sits at the first bar that reaches the bad-luck streak, with the same anchor rule as the note.
  const badIndex = bins.findIndex((bin) => bin.to >= figures.high);
  const badX = centre(badIndex < 0 ? bins.length - 1 : badIndex);
  const badSide = badX < WIDTH / 4 ? "start" : badX > (WIDTH * 3) / 4 ? "end" : "middle";
  const badAt = badSide === "start" ? badX - barWidth / 2 : badSide === "end" ? badX + barWidth / 2 : badX;

  return (
    <section className="trade-histogram">
      {title}
      <svg
        className="trade-histogram-svg"
        viewBox={`0 ${MIN_Y} ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={fillTemplate(t("trade.histogram.name"), { runs })}
        aria-describedby={summaryId}
      >
        <line className="trade-histogram-base" x1={SIDE} x2={WIDTH - SIDE} y1={BASE} y2={BASE} />
        {bins.map((bin, index) => {
          const raw = ((BASE - TOP) * bin.count) / topCount;
          // A bar for a non-empty bin is never thinner than one unit, so it stays visible.
          const height = bin.count > 0 && raw < 1 ? 1 : raw;
          return (
            <rect
              key={bin.from}
              className={barClass(index === top, bin.to >= figures.high)}
              x={centre(index) - barWidth / 2}
              y={BASE - height}
              width={barWidth}
              height={height}
            />
          );
        })}
        <text className={`trade-histogram-bad-label trade-histogram-bad-label-${badSide}`} x={badAt} y={BAD_LABEL_Y}>
          {fillTemplate(t("trade.histogram.bad-luck"), { streak: fmt(figures.high, 0) })}
        </text>
        <text className={`trade-histogram-note trade-histogram-note-${noteSide}`} x={noteAt} y={NOTE_Y}>
          {fillTemplate(t("trade.histogram.most-common"), { label: label(bins[top]), count: fmt(topCount, 0) })}
        </text>
        {bins.map((bin, index) =>
          index % every === 0 ? (
            <text key={bin.from} className="trade-histogram-tick" x={centre(index)} y={TICK_Y}>
              {label(bin)}
            </text>
          ) : null,
        )}
        <text className="trade-histogram-axis" x={WIDTH / 2} y={AXIS_Y}>
          {t("trade.histogram.axis")}
        </text>
      </svg>
      <p id={summaryId} className="trade-histogram-summary">
        {summary}
      </p>
    </section>
  );
}
