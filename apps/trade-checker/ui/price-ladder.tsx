import type { ReactNode } from "react";
import type { BreakEvenResult } from "../src/break-even";
import type { PositionResult } from "../src/position";
import type { Formatter } from "./display";
import { Money } from "./tiles";

export interface PriceLadderProps {
  readonly position: PositionResult;
  readonly breakEven: BreakEvenResult;
  readonly buyPrice: number;
  readonly target: number;
  readonly stop: number;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
  /** false leaves out the own title (the Price_Chart title names the list instead). Default true. */
  readonly heading?: boolean;
  /** The id of the element that names the list while heading is false. */
  readonly labelledBy?: string;
}

interface Rung {
  readonly id: "target" | "break-even" | "buy" | "stop";
  readonly price: number;
  /** Key of the result label, and the result; absent for the buy and break-even prices. */
  readonly resultKey?: string;
  readonly resultValue?: number;
}

/**
 * The target, break-even, buy and stop prices from highest to lowest, with the result after costs.
 * Every number comes from the existing result and goes through fmt. A hidden value shows no currency symbol.
 */
export function PriceLadder({ position, breakEven, buyPrice, target, stop, currencySymbol, fmt, t, heading = true, labelledBy }: PriceLadderProps): ReactNode {
  const rungs: Rung[] = [
    { id: "target", price: target, resultKey: "trade.ladder.profit", resultValue: position.netTargetProfit },
    { id: "buy", price: buyPrice },
    { id: "stop", price: stop, resultKey: "trade.ladder.loss", resultValue: position.netStopLoss },
  ];
  if (breakEven.status === "found") {
    // The engine gives no net result at the break-even price, so this rung shows the price only.
    rungs.push({ id: "break-even", price: breakEven.price });
  }
  rungs.sort((a, b) => b.price - a.price);
  return (
    <section className="trade-ladder">
      {heading ? <h2 className="trade-ladder-title">{t("trade.ladder.title")}</h2> : null}
      <ol className="trade-ladder-list" aria-labelledby={heading ? undefined : labelledBy}>
        {rungs.map((rung) => (
          <li key={rung.id} className={`trade-ladder-rung trade-ladder-${rung.id}`}>
            <span className="trade-ladder-name">{t(`trade.ladder.${rung.id}`)}</span>{" "}
            <Money text={fmt(rung.price, 2)} currencySymbol={currencySymbol} t={t} grouped={false} />
            {rung.resultKey === undefined || rung.resultValue === undefined ? null : (
              <p className="trade-ladder-result">
                {t(rung.resultKey)} <Money text={fmt(rung.resultValue, 2)} currencySymbol={currencySymbol} t={t} grouped={false} />
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
