import type { ReactNode } from "react";
import type { Side } from "../fees/types";
import { chargeKey, TOTAL_KEYS } from "../src/keys";
import { CENTS_PER_DOLLAR } from "../src/rounding";
import type { CostSide } from "../src/position";
import { splitSign } from "./display";
import type { Formatter } from "./display";
import { symbolFor, valueClass } from "./hidden-answer";

export interface ChargesTableProps {
  readonly captionKey: string;
  readonly side: CostSide;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

const SIDES: readonly Side[] = ["buy", "sell"];
/**
 * True when the amount shows as zero at the displayed decimals. Money shows in whole cents (MONEY_DECIMALS), so an amount shows
 * as zero when it is below half a cent: |value| x 2 x CENTS_PER_DOLLAR < 1. Example: 0.004 x 200 = 0.8, below 1, so it shows 0.00;
 * 0.006 x 200 = 1.2 shows 0.01. Decided from the number, never from the text.
 */
function showsAsZero(value: number): boolean {
  const size = value < 0 ? -value : value;
  return size * (CENTS_PER_DOLLAR + CENTS_PER_DOLLAR) < 1;
}
/**
 * One charge amount: the sign, the currency symbol and the number, formatted with fmt to 2 decimals. The symbol is
 * left out while the value is the hidden-answer placeholder. The charge table and the charge summary both use this.
 */
export function chargeMoney(
  value: number,
  currencySymbol: string,
  fmt: Formatter,
  t: (key: string) => string,
): ReactNode {
  const text = fmt(value, 2);
  const shown = splitSign(text);
  const symbol = symbolFor(text, currencySymbol, t);
  return (
    <span className="trade-value">
      {shown.sign === "" ? null : <span className="trade-sign">{shown.sign}</span>}
      {symbol === "" ? null : <span className="trade-currency">{symbol}</span>}
      <span className={valueClass("trade-number", text, t)}>{shown.digits}</span>
    </span>
  );
}

/** The charge lines of one exit, each side total, and the round-trip total. */
export function ChargesTable({ captionKey, side, currencySymbol, fmt, t }: ChargesTableProps): ReactNode {
  const money = (value: number): ReactNode => chargeMoney(value, currencySymbol, fmt, t);
  return (
    <table className="trade-charges">
      <caption>{t(captionKey)}</caption>
      {SIDES.map((which) => (
        <tbody key={which} className={"trade-charge-group trade-charge-group-" + which}>
          {side.lines
            .filter((line) => line.side === which)
            .map((line, index) => (
              <tr key={line.charge + String(index)} className={
                  "trade-charge-line" + (index === 0 ? " trade-charge-line-first" : "") + (showsAsZero(line.amount) ? " trade-charge-zero" : "")
                }>
                <th scope="row">{t(chargeKey(line.charge))}</th>
                <td>{money(line.amount)}</td>
              </tr>
            ))}
          <tr className={"trade-charge-total trade-charge-total-side trade-charge-total-" + which}>
            <th scope="row">{t(which === "buy" ? TOTAL_KEYS.buySide : TOTAL_KEYS.sellSide)}</th>
            <td>{money(which === "buy" ? side.buySideTotal : side.sellSideTotal)}</td>
          </tr>
        </tbody>
      ))}
      <tfoot>
        <tr className="trade-charge-total trade-charge-total-round">
          <th scope="row">{t(TOTAL_KEYS.roundTrip)}</th>
          <td>{money(side.roundTripTotal)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
