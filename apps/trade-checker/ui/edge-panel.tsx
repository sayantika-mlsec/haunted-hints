import type { Dispatch, ReactNode } from "react";
import type { EdgeState } from "../src/edge";
import { NumberField } from "./fields";
import { splitSign } from "./display";
import type { Formatter } from "./display";
import { symbolFor } from "./hidden-answer";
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
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

/** The only place the win-rate input lives. Shows the edge once a valid win rate is typed. */
export function EdgePanel({
  winRateText,
  winRateError,
  edge,
  currencySymbol,
  dispatch,
  disabled,
  fmt,
  t,
}: EdgePanelProps): ReactNode {
  const edgeText = fmt(edge.status === "empty" ? 0 : edge.edgeValue, 2);
  const shown = splitSign(edgeText);
  const symbol = symbolFor(edgeText, currencySymbol, t);
  return (
    <div className="trade-edge">
      <NumberField
        label={t("trade.edge.win-rate")}
        value={winRateText}
        error={winRateError}
        disabled={disabled}
        onChange={(text) => {
          dispatch({ type: "edit", field: "winRate", text });
        }}
      />
      {winRateError !== null ? null : edge.status === "empty" ? (
        <p className="trade-edge-prompt">{t("trade.edge.prompt")}</p>
      ) : (
        <p className="trade-edge-value">
          <span>{t("trade.edge.value")}</span>{" "}
          {shown.sign === "" ? null : <span className="trade-sign">{shown.sign}</span>}
          {symbol === "" ? null : <span className="trade-currency">{symbol}</span>}
          <span className="trade-number">{shown.digits}</span>
        </p>
      )}
      <p>{t("trade.edge.assumption-identical")}</p>
      <p>{t("trade.edge.assumption-typed")}</p>
    </div>
  );
}
