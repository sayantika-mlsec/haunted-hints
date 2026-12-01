import type { ReactNode } from "react";
import type { BreakEvenResult } from "../src/break-even";
import type { PositionResult } from "../src/position";
import { fillTemplate } from "../src/learn/templates";
import type { Formatter } from "./display";
import { isHiddenAnswer, symbolFor, valueClass } from "./hidden-answer";

export interface TilesProps {
  readonly position: PositionResult;
  readonly breakEven: BreakEvenResult;
  readonly buyPrice: number;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  /** true when the stop is too tight (see isStopTooTight): the "% of 1R" figure is not shown. */
  readonly stopTooTight?: boolean;
  readonly t: (key: string) => string;
}

/** Round-trip cost at the stop as a percent of 1R. Not rounded here; the caller rounds for display only. */
export function costPercentOfR(costAtStop: number, priceRisk: number): number {
  return (costAtStop / priceRisk) * 100;
}

export interface MoneyProps {
  readonly text: string;
  readonly currencySymbol: string;
  readonly t: (key: string) => string;
  /** false where the symbol and the number are separate grid cells (the price ladder rung). Default true. */
  readonly grouped?: boolean;
}

/**
 * A money figure: the currency symbol is left out while the value is the hidden-answer placeholder.
 * The symbol and number sit in one trade-value element, which the stylesheet keeps on one line.
 */
export function Money({ text, currencySymbol, t, grouped = true }: MoneyProps): ReactNode {
  const parts = (
    <>
      {symbolFor(text, currencySymbol, t) !== "" ? <span className="trade-currency">{currencySymbol}</span> : null}
      <span className={valueClass("trade-number", text, t)}>{text}</span>
    </>
  );
  return grouped ? <span className="trade-value">{parts}</span> : parts;
}

/** The four tiles of the Check tab. Every number comes from the existing result and goes through fmt. */
export function Tiles({ position, breakEven, buyPrice, currencySymbol, fmt, stopTooTight = false, t }: TilesProps): ReactNode {
  const sharesText = fmt(position.shares, 0);
  const valueText = fmt(position.positionValue, 2);
  const riskText = fmt(position.priceRisk, 2);
  const costText = fmt(position.atStop.roundTripTotal, 2);
  const percentText = stopTooTight ? "" : fmt(costPercentOfR(position.atStop.roundTripTotal, position.priceRisk), 1);
  const breakEvenText = breakEven.status === "found" ? fmt(breakEven.price, 2) : "";
  // The distance is hidden together with the break-even price.
  const distanceText =
    breakEven.status !== "found"
      ? ""
      : isHiddenAnswer(breakEvenText, t)
        ? breakEvenText
        : fmt(breakEven.price - buyPrice, 2);
  return (
    <>
      {/* Hidden by the clip rule only: screen readers still reach the heading, so the heading order stays valid. */}
      <h2 className="trade-tiles-title trade-visually-hidden">{t("trade.tiles.title")}</h2>
      <ul className="trade-tiles">
      <li className="trade-tile trade-tile-shares">
        <h3 className="trade-tile-title">{t("trade.tile.shares")}</h3>
        <p className="trade-tile-value">
          <span className={valueClass("trade-number", sharesText, t)}>{sharesText}</span>
        </p>
        <p className="trade-tile-note">
          {t("trade.tile.position-value")} <Money text={valueText} currencySymbol={currencySymbol} t={t} />
        </p>
      </li>
      <li className="trade-tile trade-tile-risk">
        <h3 className="trade-tile-title">{t("trade.tile.risk")}</h3>
        <p className="trade-tile-value">
          <Money text={riskText} currencySymbol={currencySymbol} t={t} />
        </p>
        <p className="trade-tile-note">{t("trade.tile.before-costs")}</p>
      </li>
      <li className="trade-tile trade-tile-cost">
        <h3 className="trade-tile-title">{t("trade.tile.cost")}</h3>
        <p className="trade-tile-value">
          <Money text={costText} currencySymbol={currencySymbol} t={t} />
        </p>
        <p className="trade-tile-note">{t("trade.tile.at-stop")}</p>
        {stopTooTight ? null : (
          <p className={valueClass("trade-tile-note trade-tile-percent", percentText, t)}>
            {isHiddenAnswer(percentText, t) ? percentText : fillTemplate(t("trade.tile.percent-of-r"), { percent: percentText })}
          </p>
        )}
      </li>
      <li className="trade-tile trade-tile-break-even">
        <h3 className="trade-tile-title">{t("trade.tile.break-even")}</h3>
        {breakEven.status === "found" ? (
          <>
            <p className="trade-tile-value">
              <Money text={breakEvenText} currencySymbol={currencySymbol} t={t} />
            </p>
            <p className="trade-tile-note">
              <Money text={distanceText} currencySymbol={currencySymbol} t={t} />
              {isHiddenAnswer(distanceText, t) ? null : <> {t("trade.tile.over-buy")}</>}
            </p>
          </>
        ) : (
          <p className="trade-tile-note">{t("trade.tile.break-even-none")}</p>
        )}
      </li>
      </ul>
    </>
  );
}
