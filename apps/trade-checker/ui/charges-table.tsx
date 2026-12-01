import type { ReactNode } from "react";
import type { Side } from "../fees/types";
import { chargeKey, TOTAL_KEYS } from "../src/keys";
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
        <tbody key={which}>
          {side.lines
            .filter((line) => line.side === which)
            .map((line, index) => (
              <tr key={line.charge + String(index)} className="trade-charge-line">
                <th scope="row">{t(chargeKey(line.charge))}</th>
                <td>{money(line.amount)}</td>
              </tr>
            ))}
          <tr className="trade-charge-total">
            <th scope="row">{t(which === "buy" ? TOTAL_KEYS.buySide : TOTAL_KEYS.sellSide)}</th>
            <td>{money(which === "buy" ? side.buySideTotal : side.sellSideTotal)}</td>
          </tr>
        </tbody>
      ))}
      <tfoot>
        <tr className="trade-charge-total">
          <th scope="row">{t(TOTAL_KEYS.roundTrip)}</th>
          <td>{money(side.roundTripTotal)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
