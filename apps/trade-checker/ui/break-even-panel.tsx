import type { ReactNode } from "react";
import type { BreakEvenResult, BreakEvenWinRate } from "../src/break-even";
import type { Profile } from "../fees/types";
import { splitSign } from "./display";
import type { Formatter } from "./display";
import { isHiddenAnswer, symbolFor, valueClass } from "./hidden-answer";

export interface BreakEvenPanelProps {
  readonly profile: Profile;
  readonly breakEven: BreakEvenResult;
  readonly winRate: BreakEvenWinRate;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

const PERCENT = 100;
const PERCENT_SIGN = "%";

/** Break-even price and break-even win rate, with their notes and assumption. */
export function BreakEvenPanel({ profile, breakEven, winRate, currencySymbol, fmt, t }: BreakEvenPanelProps): ReactNode {
  const priceText = fmt(breakEven.status === "found" ? breakEven.price : 0, 2);
  const price = splitSign(priceText);
  const symbol = symbolFor(priceText, currencySymbol, t);
  const rateText = winRate.status === "ok" ? fmt(winRate.value * PERCENT, 2) : "";
  return (
    <div className="trade-break-even">
      {breakEven.status === "found" ? (
        <>
          <p className="trade-break-even-price">
            <span>{t("trade.break-even.price")}</span>{" "}
            <span className="trade-value trade-break-even-value">
              {price.sign === "" ? null : <span className="trade-sign">{price.sign}</span>}
              {symbol === "" ? null : <span className="trade-currency">{symbol}</span>}
              <span className={valueClass("trade-number", priceText, t)}>{price.digits}</span>
            </span>
          </p>
          <p>{t("trade.break-even.grid-note")}</p>
          {profile === "india-stock-delivery" ? <p>{t("trade.break-even.tick-note")}</p> : null}
        </>
      ) : (
        <p className="trade-break-even-not-found">{t("trade.break-even.not-found")}</p>
      )}
      {winRate.status === "ok" ? (
        <p className="trade-break-even-win-rate">
          <span>{t("trade.break-even-win-rate.label")}</span>{" "}
          <span className="trade-value">
            <span className={valueClass("trade-number", rateText, t)}>{rateText}</span>
            {isHiddenAnswer(rateText, t) ? null : <span>{PERCENT_SIGN}</span>}
          </span>
        </p>
      ) : (
        <p className="trade-break-even-unreachable">{t("trade.break-even-win-rate.unreachable")}</p>
      )}
      <p>{t("trade.break-even-win-rate.assumption")}</p>
    </div>
  );
}
