import { useId } from "react";
import type { ReactNode } from "react";
import { LEARN_HIDDEN_KEY } from "../src/learn/keys";
import { fillTemplate } from "../src/learn/templates";
import type { AccountBandPoint } from "../src/simulator/accounts";
import {
  BOTTOM,
  LOWEST_LABEL_Y,
  SIDE,
  TRADE_LABEL_Y,
  VIEW_BOX,
  WIDTH,
  bandPath,
  layoutAccount,
  middlePoints,
  placeLabels,
} from "./account-chart-layout";
import type { Formatter } from "./display";
import { HIDDEN_CLASS, isHiddenAnswer, symbolFor } from "./hidden-answer";
import { MONEY_DECIMALS } from "./money-decimals";

export interface AccountChartProps {
  /** One point for each sampled trade, from the account simulation. */
  readonly band: readonly AccountBandPoint[];
  /** The starting account value. */
  readonly account: number;
  readonly tradesPerRun: number;
  readonly runCount: number;
  /** Net profit of one trade at the target, after costs: the win size. */
  readonly netTargetProfit: number;
  /** Net loss of one trade at the stop, after costs: the loss size. */
  readonly netStopLoss: number;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

/**
 * The Account_Panel: a title, one inline SVG of the account over the trades, a two-line legend and a text summary of the same data.
 * The band runs from the 5th to the 95th percentile of the runs at each sampled trade, the solid line is the 50th
 * percentile and the dashed line is the starting account. Every number goes through fmt.
 * While the win size or the loss size is hidden in learning mode, only the title and the hidden label show.
 */
export function AccountChart({
  band,
  account,
  tradesPerRun,
  runCount,
  netTargetProfit,
  netStopLoss,
  currencySymbol,
  fmt,
  t,
}: AccountChartProps): ReactNode {
  const summaryId = useId();
  const layout = layoutAccount(band, account, tradesPerRun);
  const last = band[band.length - 1];
  const lastPoint = layout?.points[layout.points.length - 1];
  if (layout === null || last === undefined || lastPoint === undefined) return null;

  const trades = fmt(tradesPerRun, 0);
  const title = <h3 className="trade-account-title">{fillTemplate(t("trade.account.title"), { trades })}</h3>;
  // The same signal as the Drop_Tiles: the money figures as the Simulate Stage shows them.
  const sizesHidden =
    isHiddenAnswer(fmt(netTargetProfit, MONEY_DECIMALS), t) || isHiddenAnswer(fmt(netStopLoss, MONEY_DECIMALS), t);
  if (sizesHidden) {
    return (
      <section className="trade-account-panel">
        {title}
        <p className={"trade-account-hidden " + HIDDEN_CLASS}>{t(LEARN_HIDDEN_KEY)}</p>
      </section>
    );
  }

  const money = (value: number): string => {
    const text = fmt(value, MONEY_DECIMALS);
    return symbolFor(text, currencySymbol, t) + text;
  };
  const startText = money(account);
  const middleText = money(last.middle);
  const startLabel = fillTemplate(t("trade.account.label.start"), { amount: startText });
  const middleLabel = fillTemplate(t("trade.account.label.middle"), { amount: middleText });
  const lowestText = money(layout.min);
  const spots = placeLabels(layout, startLabel.length, middleLabel.length, lowestText.length);
  // A lowest value of zero gets a thin line at the bottom of the plot, so the label has something to name.
  const lowestIsZero = layout.min === 0;
  const rightEdge = WIDTH - SIDE;

  return (
    <section className="trade-account-panel">
      {title}
      <svg
        className="trade-account-svg"
        viewBox={VIEW_BOX}
        role="img"
        aria-label={fillTemplate(t("trade.account.name"), { trades, runs: fmt(runCount, 0) })}
        aria-describedby={summaryId}
      >
        <path className="trade-account-band" aria-hidden="true" d={bandPath(layout.points)} />
        <polyline className="trade-account-middle" aria-hidden="true" points={middlePoints(layout.points)} />
        <line className="trade-account-start-line" aria-hidden="true" x1={SIDE} x2={rightEdge} y1={layout.startY} y2={layout.startY} />
        {lowestIsZero ? (
          <line className="trade-account-zero-line" aria-hidden="true" x1={SIDE} x2={rightEdge} y1={BOTTOM} y2={BOTTOM} />
        ) : null}
        <text className="trade-account-label trade-account-label-start" aria-hidden="true" x={SIDE} y={spots.start.y}>
          {startLabel}
        </text>
        <text className="trade-account-label trade-account-label-middle" aria-hidden="true" x={rightEdge} y={spots.middle.y}>
          {middleLabel}
        </text>
        <text className="trade-account-label trade-account-label-lowest" aria-hidden="true" x={SIDE} y={LOWEST_LABEL_Y}>
          {lowestText}
        </text>
        <text className="trade-account-label trade-account-label-first" aria-hidden="true" x={SIDE} y={TRADE_LABEL_Y}>
          {fillTemplate(t("trade.account.label.trade"), { trade: fmt(0, 0) })}
        </text>
        <text className="trade-account-label trade-account-label-last" aria-hidden="true" x={rightEdge} y={TRADE_LABEL_Y}>
          {fillTemplate(t("trade.account.label.trade"), { trade: trades })}
        </text>
      </svg>
      <div className="trade-account-legend">
        <p className="trade-account-legend-line">
          <span className="trade-account-swatch trade-account-swatch-line" aria-hidden="true" />
          {t("trade.account.legend-line")}
        </p>
        <p className="trade-account-legend-line">
          <span className="trade-account-swatch trade-account-swatch-band" aria-hidden="true" />
          {t("trade.account.legend-band")}
        </p>
      </div>
      <div id={summaryId} className="trade-account-summary">
        <p className="trade-account-summary-line">{fillTemplate(t("trade.account.summary-start"), { start: startText })}</p>
        <p className="trade-account-summary-line">
          {fillTemplate(t("trade.account.summary-typical"), { trades, middle: middleText })}
        </p>
        <p className="trade-account-summary-line">
          {fillTemplate(t("trade.account.summary-range"), { low: money(last.low), high: money(last.high) })}
        </p>
      </div>
    </section>
  );
}
