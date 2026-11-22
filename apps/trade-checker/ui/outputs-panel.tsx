import type { ReactNode } from "react";
import type { PositionResult } from "../src/position";
import type { Formatter } from "./display";

export interface OutputsPanelProps {
  readonly position: PositionResult;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

interface Row {
  readonly key: string;
  readonly value: number;
  readonly decimals: number;
  readonly money: boolean;
}

/** Position outputs. Every number goes through fmt (displayNumber). */
export function OutputsPanel({ position, currencySymbol, fmt, t }: OutputsPanelProps): ReactNode {
  const rows: readonly Row[] = [
    { key: "trade.output.shares", value: position.shares, decimals: 0, money: false },
    { key: "trade.output.position-value", value: position.positionValue, decimals: 2, money: true },
    { key: "trade.output.price-risk", value: position.priceRisk, decimals: 2, money: true },
    { key: "trade.output.gross-target-profit", value: position.grossTargetProfit, decimals: 2, money: true },
    { key: "trade.output.cost-at-target", value: position.atTarget.roundTripTotal, decimals: 2, money: true },
    { key: "trade.output.cost-at-stop", value: position.atStop.roundTripTotal, decimals: 2, money: true },
    { key: "trade.output.net-target-profit", value: position.netTargetProfit, decimals: 2, money: true },
    { key: "trade.output.net-stop-loss", value: position.netStopLoss, decimals: 2, money: true },
    { key: "trade.output.r-multiple", value: position.rMultiple, decimals: 2, money: false },
  ];
  const sourceKey = position.sharesSource === "override" ? "trade.shares.source-override" : "trade.shares.source-formula";
  return (
    <div className="trade-output-list">
      <dl>
        {rows.map((row) => (
          <div key={row.key} className="trade-output-row">
            <dt>{t(row.key)}</dt>
            <dd>
              {row.money ? <span className="trade-currency">{currencySymbol}</span> : null}
              <span className="trade-number">{fmt(row.value, row.decimals)}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="trade-shares-source">{t(sourceKey)}</p>
    </div>
  );
}
