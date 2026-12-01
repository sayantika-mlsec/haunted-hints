import type { ReactNode } from "react";
import { TOTAL_KEYS } from "../src/keys";
import type { CostSide } from "../src/position";
import { chargeMoney } from "./charges-table";
import type { Formatter } from "./display";

export interface ChargeSummaryProps {
  /** The existing result for a sale at the target. */
  readonly atTarget: CostSide;
  /** The existing result for a sale at the stop. */
  readonly atStop: CostSide;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  /** The id of the Charges heading that the link goes to. */
  readonly headingId: string;
  readonly t: (key: string) => string;
}

/**
 * The compact charge summary at the bottom of the Checks panel: the buy-side total, the sell-side total
 * and the round-trip total, at the target and at the stop. Every figure is a value ChargesTable shows too (atTarget
 * and atStop, no new sum), written by the same chargeMoney, so the currency symbol and the hidden-answer placeholder
 * behave the same. The link under it goes to the Charges heading, where both full tables are always shown.
 */
export function ChargeSummary({ atTarget, atStop, currencySymbol, fmt, headingId, t }: ChargeSummaryProps): ReactNode {
  const rows: ReadonlyArray<{ readonly key: string; readonly target: number; readonly stop: number }> = [
    { key: TOTAL_KEYS.buySide, target: atTarget.buySideTotal, stop: atStop.buySideTotal },
    { key: TOTAL_KEYS.sellSide, target: atTarget.sellSideTotal, stop: atStop.sellSideTotal },
    { key: TOTAL_KEYS.roundTrip, target: atTarget.roundTripTotal, stop: atStop.roundTripTotal },
  ];
  return (
    <div className="trade-charge-summary">
      <table className="trade-charge-summary-table">
        <caption className="trade-charge-summary-caption">{t("trade.checks.charges-title")}</caption>
        <thead>
          <tr>
            <td />
            <th scope="col">{t("trade.checks.summary-at-target")}</th>
            <th scope="col">{t("trade.checks.summary-at-stop")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="trade-charge-summary-row">
              <th scope="row">{t(row.key)}</th>
              <td>{chargeMoney(row.target, currencySymbol, fmt, t)}</td>
              <td>{chargeMoney(row.stop, currencySymbol, fmt, t)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <a
        className="trade-charge-summary-link"
        href={"#" + headingId}
        onClick={(event) => {
          // Move focus to the heading instead of changing the address, so the page keeps its address and the
          // screen reader reads the heading. Focus also scrolls the heading into view.
          const heading = document.getElementById(headingId);
          if (heading === null) return;
          event.preventDefault();
          heading.focus();
        }}
      >
        {t("trade.checks.summary-link")}
      </a>
    </div>
  );
}
