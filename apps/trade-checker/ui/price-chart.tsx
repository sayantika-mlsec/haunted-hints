import { useId, useState } from "react";
import type { ReactNode } from "react";
import type { BreakEvenResult } from "../src/break-even";
import type { PositionResult } from "../src/position";
import { LEARN_HIDDEN_KEY } from "../src/learn/keys";
import { fillTemplate } from "../src/learn/templates";
import { DetailsBlock, DetailsButton } from "./details-button";
import { splitSign } from "./display";
import type { Formatter } from "./display";
import { HIDDEN_CLASS, isHiddenAnswer } from "./hidden-answer";
import { PriceLadder } from "./price-ladder";
import type { LadderWorking } from "./price-ladder";
import {
  ABOVE_BASELINE_OFFSET,
  BELOW_BASELINE_OFFSET,
  CHART_BOTTOM,
  CHART_SPAN,
  CHART_TOP,
  MAX_LABEL_WIDTH,
  SECOND_LINE_DY,
  VIEW_HEIGHT,
  fitFor,
  layoutChart,
  placeBreakEven,
  splitLabel,
} from "./price-chart-layout";
import type { ChartKind } from "./price-chart-layout";

export interface PriceChartProps {
  readonly position: PositionResult;
  readonly breakEven: BreakEvenResult;
  readonly buyPrice: number;
  readonly target: number;
  readonly stop: number;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  /** true when the stop is too tight (see isStopTooTight): the target label leaves out the R figure. */
  readonly stopTooTight?: boolean;
  readonly t: (key: string) => string;
  /** The numbers of the working lines in the list. Absent: the list shows no working. */
  readonly working?: LadderWorking;
}

// Drawing numbers of the viewBox "0 0 360 VIEW_HEIGHT" (Requirement 138: room above the target line and
// under the stop line for the two-line labels). The bar and the label column.
const VIEW_BOX = `0 0 360 ${String(VIEW_HEIGHT)}`;
const BAR_X = 60;
const BAR_WIDTH = 40;
const BAR_RADIUS = 6;
const LINE_X1 = 50;
const LINE_X2 = 350;
const LABEL_X = 112;
const STROKE_WIDTH = 2;
const BREAK_EVEN_STROKE_WIDTH = 1.5;
const BREAK_EVEN_DASH = "5 4";
/** One line of a label. `result` is set on the second line of the target and stop labels, for the profit or loss colour. */
interface LabelLine {
  readonly text: string;
  readonly result?: "profit" | "loss";
}
const FIT_CLASS: Readonly<Record<"small" | "smaller" | "squeeze", string>> = {
  small: "trade-chart-fit-small",
  smaller: "trade-chart-fit-smaller",
  squeeze: "trade-chart-fit-smaller",
};
const plain = (lines: readonly string[]): readonly LabelLine[] => lines.map((text) => ({ text }));
/** The class suffix of each level. */
const CLASS_NAME: Readonly<Record<ChartKind, string>> = {
  target: "target",
  breakEven: "breakeven",
  buy: "buy",
  stop: "stop",
};

/**
 * The price levels as one inline SVG, with the old ladder list behind a "Price levels as a list" button.
 * Every figure comes from the existing result and goes through fmt. The only calculation is the linear
 * map of price to height in price-chart-layout.ts. While any shown figure is hidden, nothing is drawn.
 */
export function PriceChart({
  position,
  breakEven,
  buyPrice,
  target,
  stop,
  currencySymbol,
  fmt,
  stopTooTight = false,
  t,
  working,
}: PriceChartProps): ReactNode {
  const titleId = useId();
  const listId = useId();
  const [open, setOpen] = useState(false);

  const breakEvenPrice = breakEven.status === "found" ? breakEven.price : null;
  const priceTexts: Record<ChartKind, string> = {
    target: fmt(target, 2),
    breakEven: breakEvenPrice === null ? "" : fmt(breakEvenPrice, 2),
    buy: fmt(buyPrice, 2),
    stop: fmt(stop, 2),
  };
  const profitText = fmt(position.netTargetProfit, 2);
  const lossText = fmt(position.netStopLoss, 2);
  const rText = stopTooTight ? "" : fmt(position.rMultiple, 2);
  const shown = [priceTexts.target, priceTexts.buy, priceTexts.stop, profitText, lossText];
  if (breakEvenPrice !== null) shown.push(priceTexts.breakEven);
  if (!stopTooTight) shown.push(rText);
  const hidden = shown.some((text) => isHiddenAnswer(text, t));

  const money = (text: string): string => currencySymbol + text;
  // Line 2 of the target and stop labels: Profit or Loss by the sign of the result, the amount with no sign.
  // `lossFigure` is true for the stop, where the analysis figure (netStopLoss) is a loss when it has no sign, so the
  // result of selling at the stop is its negative.
  const resultLine = (text: string, withR: boolean, lossFigure: boolean): LabelLine => {
    const split = splitSign(text);
    const noSign = split.sign === "";
    const kind = noSign !== lossFigure ? "profit" : "loss";
    let line = fillTemplate(t(kind === "profit" ? "trade.chart.profit" : "trade.chart.loss"), { amount: money(split.digits) });
    if (withR) line = fillTemplate(t("trade.chart.with-r"), { result: line, r: rText });
    return { text: line, result: kind };
  };

  let drawing: ReactNode = null;
  let apartNote = false;
  if (hidden) {
    drawing = <p className={"trade-chart-hidden " + HIDDEN_CLASS}>{t(LEARN_HIDDEN_KEY)}</p>;
  } else {
    // The target and stop labels are always two lines. The break-even and buy labels stay one line.
    const split: Record<ChartKind, readonly LabelLine[]> = {
      target: [
        { text: fillTemplate(t("trade.chart.sell-target"), { price: money(priceTexts.target) }) },
        resultLine(profitText, !stopTooTight, false),
      ],
      breakEven: plain(splitLabel(fillTemplate(t("trade.chart.breakeven"), { price: money(priceTexts.breakEven) }))),
      buy: plain(splitLabel(fillTemplate(t("trade.chart.buy"), { price: money(priceTexts.buy) }))),
      stop: [
        { text: fillTemplate(t("trade.chart.sell-stop"), { price: money(priceTexts.stop) }) },
        resultLine(lossText, false, true),
      ],
    };
    // The break-even line is placed inside the bar for drawing only. Its label keeps the real price.
    // It is also drawn at least 10 units above the buy line, so a break-even a few cents above buy is still a visible line.
    let placedBreakEven = buyPrice;
    if (breakEvenPrice !== null) {
      const placed = placeBreakEven(buyPrice, breakEvenPrice, target, stop);
      placedBreakEven = placed.price;
      apartNote = placed.shifted;
    }
    const layout = layoutChart({
      target,
      stop,
      buy: buyPrice,
      breakEven: placedBreakEven,
      hasBreakEven: breakEvenPrice !== null,
      lines: {
        target: split.target.length,
        breakEven: split.breakEven.length,
        buy: split.buy.length,
        stop: split.stop.length,
      },
    });
    const buyLevel = layout?.levels.find((level) => level.kind === "buy");
    if (layout !== null && buyLevel !== undefined) {
      const ariaValues = {
        target: money(priceTexts.target),
        "break-even": money(priceTexts.breakEven),
        buy: money(priceTexts.buy),
        stop: money(priceTexts.stop),
      };
      const ariaKey = breakEvenPrice === null ? "trade.chart.aria-no-break-even" : "trade.chart.aria";
      drawing = (
        <svg className="trade-chart-svg" viewBox={VIEW_BOX} role="img" aria-label={fillTemplate(t(ariaKey), ariaValues)}>
          <rect className="trade-chart-bar" aria-hidden="true" x={BAR_X} y={CHART_TOP} width={BAR_WIDTH} height={CHART_SPAN} rx={BAR_RADIUS} />
          <rect
            className="trade-chart-part trade-chart-part-good"
            aria-hidden="true"
            x={BAR_X}
            y={CHART_TOP}
            width={BAR_WIDTH}
            height={buyLevel.y - CHART_TOP}
            rx={BAR_RADIUS}
          />
          <rect
            className="trade-chart-part trade-chart-part-bad"
            aria-hidden="true"
            x={BAR_X}
            y={buyLevel.y}
            width={BAR_WIDTH}
            height={CHART_BOTTOM - buyLevel.y}
            rx={BAR_RADIUS}
          />
          {layout.levels.map((level) => (
            <line
              key={level.kind}
              className={`trade-chart-line trade-chart-line-${CLASS_NAME[level.kind]}`}
              aria-hidden="true"
              x1={LINE_X1}
              y1={level.y}
              x2={LINE_X2}
              y2={level.y}
              strokeWidth={level.kind === "breakEven" ? BREAK_EVEN_STROKE_WIDTH : STROKE_WIDTH}
              strokeDasharray={level.kind === "breakEven" ? BREAK_EVEN_DASH : undefined}
            />
          ))}
          {layout.levels.map((level) => (
            <text
              key={level.kind}
              className={`trade-chart-label trade-chart-label-${CLASS_NAME[level.kind]}`}
              x={LABEL_X}
              y={level.labelTop + (level.kind === "target" || level.kind === "breakEven" ? ABOVE_BASELINE_OFFSET : BELOW_BASELINE_OFFSET)}
            >
              {split[level.kind].map((line, index) => {
                const fit = fitFor(line.text);
                const classes: string[] = [];
                if (fit !== "normal") classes.push(FIT_CLASS[fit]);
                if (line.result !== undefined) classes.push("trade-chart-result-" + line.result);
                return (
                  <tspan
                    key={index}
                    x={LABEL_X}
                    dy={index === 0 ? undefined : SECOND_LINE_DY}
                    className={classes.length === 0 ? undefined : classes.join(" ")}
                    textLength={fit === "squeeze" ? MAX_LABEL_WIDTH : undefined}
                    lengthAdjust={fit === "squeeze" ? "spacingAndGlyphs" : undefined}
                  >
                    {line.text}
                  </tspan>
                );
              })}
            </text>
          ))}
        </svg>
      );
    }
  }

  return (
    <section className="trade-chart-panel" aria-labelledby={titleId}>
      <h2 id={titleId} className="trade-chart-title">
        {t("trade.ladder.title")}
      </h2>
      {drawing}
      {apartNote && drawing !== null && !hidden ? <p className="trade-chart-note">{t("trade.chart.apart-note")}</p> : null}
      <div className="trade-details trade-chart-list">
        <DetailsButton
          label={t("trade.chart.list-button")}
          open={open}
          controls={listId}
          onToggle={() => {
            setOpen((was) => !was);
          }}
        />
        <DetailsBlock id={listId} open={open}>
          <PriceLadder
            position={position}
            breakEven={breakEven}
            buyPrice={buyPrice}
            target={target}
            stop={stop}
            currencySymbol={currencySymbol}
            fmt={fmt}
            t={t}
            heading={false}
            labelledBy={titleId}
            working={working}
          />
        </DetailsBlock>
      </div>
    </section>
  );
}
