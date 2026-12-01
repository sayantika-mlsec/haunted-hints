import type { ReactNode } from "react";
import type { PositionResult } from "../src/position";
import { splitSign } from "./display";
import type { Formatter } from "./display";
import { symbolFor, valueClass } from "./hidden-answer";

export interface OutputsPanelProps {
  readonly position: PositionResult;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  /** true when the stop is too tight (see isStopTooTight): the R-multiple is replaced by the verdict. */
  readonly stopTooTight?: boolean;
  readonly t: (key: string) => string;
}

const R_MULTIPLE_KEY = "trade.output.r-multiple";
const STOP_TOO_TIGHT_KEY = "trade.output.stop-too-tight";
interface Row {
  readonly key: string;
  readonly value: number;
  readonly decimals: number;
  readonly money: boolean;
}

/** Position outputs. Every number goes through fmt (displayNumber). */
export function OutputsPanel({ position, currencySymbol, fmt, stopTooTight = false, t }: OutputsPanelProps): ReactNode {
  const rows: readonly Row[] = [
    { key: "trade.output.shares", value: position.shares, decimals: 0, money: false },
    { key: "trade.output.position-value", value: position.positionValue, decimals: 2, money: true },
    { key: "trade.output.price-risk", value: position.priceRisk, decimals: 2, money: true },
    { key: "trade.output.gross-target-profit", value: position.grossTargetProfit, decimals: 2, money: true },
    { key: "trade.output.cost-at-target", value: position.atTarget.roundTripTotal, decimals: 2, money: true },
    { key: "trade.output.cost-at-stop", value: position.atStop.roundTripTotal, decimals: 2, money: true },
    { key: "trade.output.net-target-profit", value: position.netTargetProfit, decimals: 2, money: true },
    { key: "trade.output.net-stop-loss", value: position.netStopLoss, decimals: 2, money: true },
    { key: R_MULTIPLE_KEY, value: position.rMultiple, decimals: 2, money: false },
  ];
  const visibleRows = stopTooTight ? rows.filter((row) => row.key !== R_MULTIPLE_KEY) : rows;
  const sourceKey = position.sharesSource === "override" ? "trade.shares.source-override" : "trade.shares.source-formula";
  return (
    <div className="trade-output-list">
      <dl>
        {visibleRows.map((row) => {
          const text = fmt(row.value, row.decimals);
          const shown = row.money ? splitSign(text) : { sign: "", digits: text };
          return (
            <div key={row.key} className="trade-output-row">
              <dt>{t(row.key)}</dt>
              <dd>
                {shown.sign !== "" ? <span className="trade-sign">{shown.sign}</span> : null}
                {row.money && symbolFor(text, currencySymbol, t) !== "" ? <span className="trade-currency">{currencySymbol}</span> : null}
                <span className={valueClass("trade-number", text, t)}>{shown.digits}</span>
              </dd>
            </div>
          );
        })}
      </dl>
      {stopTooTight ? <p className="trade-stop-too-tight">{t(STOP_TOO_TIGHT_KEY)}</p> : null}
      <p className="trade-shares-source">{t(sourceKey)}</p>
    </div>
  );
}
