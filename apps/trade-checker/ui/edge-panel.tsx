import type { Dispatch, ReactNode } from "react";
import type { EdgeState } from "../src/edge";
import { WinRateField } from "./win-rate-field";
import { splitSign } from "./display";
import type { Formatter } from "./display";
import { symbolFor, valueClass } from "./hidden-answer";
import type { FormAction } from "./form-state";

export interface EdgePanelProps {
  readonly winRateText: string;
  /** Translated error text for the win rate, or null. */
  readonly winRateError: string | null;
  readonly edge: EdgeState;
  readonly currencySymbol: string;
  readonly dispatch: Dispatch<FormAction>;
  /** true while a learning problem has started */
  readonly disabled?: boolean;
  /** Default true, and the app never sets it to false: the Edge box shows on every tab. */
  readonly showWinRate?: boolean;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

/**
 * Shows the edge once a valid win rate is typed. The Edge win-rate box is rendered here. The
 * Simulate tab has its own box in the Stage.
 */
export function EdgePanel({
  winRateText,
  winRateError,
  edge,
  currencySymbol,
  dispatch,
  disabled,
  showWinRate = true,
  fmt,
  t,
}: EdgePanelProps): ReactNode {
  const edgeText = fmt(edge.status === "empty" ? 0 : edge.edgeValue, 2);
  const shown = splitSign(edgeText);
  const symbol = symbolFor(edgeText, currencySymbol, t);
  return (
    <div className="trade-edge">
      {showWinRate ? (
        <WinRateField winRateText={winRateText} winRateError={winRateError} dispatch={dispatch} disabled={disabled} t={t} />
      ) : null}
      {winRateError !== null ? null : edge.status === "empty" ? (
        <p className="trade-edge-prompt">{t("trade.edge.prompt")}</p>
      ) : (
        <p className="trade-edge-value">
          <span>{t("trade.edge.value")}</span>{" "}
          <span className="trade-value">
            {shown.sign === "" ? null : <span className="trade-sign">{shown.sign}</span>}
            {symbol === "" ? null : <span className="trade-currency">{symbol}</span>}
            <span className={valueClass("trade-number", edgeText, t)}>{shown.digits}</span>
          </span>
        </p>
      )}
      <p>{t("trade.edge.assumption-identical")}</p>
      <p>{t("trade.edge.assumption-typed")}</p>
    </div>
  );
}
