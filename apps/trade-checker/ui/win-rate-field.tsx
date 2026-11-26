import type { Dispatch, ReactNode } from "react";
import { NumberField } from "./fields";
import type { FormAction } from "./form-state";

export interface WinRateFieldProps {
  readonly winRateText: string;
  /** Translated error text for the win rate, or null. */
  readonly winRateError: string | null;
  readonly dispatch: Dispatch<FormAction>;
  /** true while a learning problem has started */
  readonly disabled?: boolean;
  readonly t: (key: string) => string;
}

/**
 * The one win-rate box. The app renders it in exactly one place at a time: the Edge section on the
 * Check and Learn tabs, and the Simulate Stage on the Simulate tab. It sits outside every fieldset.
 */
export function WinRateField({ winRateText, winRateError, dispatch, disabled, t }: WinRateFieldProps): ReactNode {
  return (
    <NumberField
      label={t("trade.edge.win-rate")}
      value={winRateText}
      error={winRateError}
      disabled={disabled}
      onChange={(text) => {
        dispatch({ type: "edit", field: "winRate", text });
      }}
    />
  );
}
