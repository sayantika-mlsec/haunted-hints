import { useId } from "react";
import type { ReactNode } from "react";
import { LEARN_HIDDEN_KEY } from "../src/learn/keys";
import { fillTemplate } from "../src/learn/templates";
import type { AccountBandPoint } from "../src/simulator/accounts";
import { LABEL_GAP, SIDE, TRADE_LABEL_Y, VIEW_BOX, WIDTH, bandPath, layoutAccount, middlePoints } from "./account-chart-layout";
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
 * The Account_Panel: a title, one inline SVG of the account over the trades, a caption and a text summary of the same data.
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
  const summary = fillTemplate(t("trade.account.summary"), {
    trades,
    middle: money(last.middle),
    low: money(last.low),
    high: money(last.high),
  });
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
        <text className="trade-account-label trade-account-label-start" aria-hidden="true" x={SIDE} y={layout.startY - LABEL_GAP}>
          {t("trade.account.label.start")}
        </text>
        <text className="trade-account-label trade-account-label-middle" aria-hidden="true" x={rightEdge} y={lastPoint.middle - LABEL_GAP}>
          {t("trade.account.label.middle")}
        </text>
        <text className="trade-account-label trade-account-label-first" aria-hidden="true" x={SIDE} y={TRADE_LABEL_Y}>
          {fillTemplate(t("trade.account.label.trade"), { trade: fmt(0, 0) })}
        </text>
        <text className="trade-account-label trade-account-label-last" aria-hidden="true" x={rightEdge} y={TRADE_LABEL_Y}>
          {fillTemplate(t("trade.account.label.trade"), { trade: trades })}
        </text>
      </svg>
      <p className="trade-account-caption">{t("trade.account.caption")}</p>
      <p id={summaryId} className="trade-account-summary">
        {summary}
      </p>
    </section>
  );
}
