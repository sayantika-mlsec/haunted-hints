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
  /** The form field this box edits. Default: the Edge win rate. */
  readonly field?: "winRate" | "simWinRate";
  /** The label key. Default: the Edge label. */
  readonly labelKey?: string;
  readonly t: (key: string) => string;
}

/**
 * A win-rate box. The Edge section holds the one for the Edge check, and the Simulate Stage holds
 * its own, with its own field and label. It sits outside every fieldset.
 */
export function WinRateField({
  winRateText,
  winRateError,
  dispatch,
  disabled,
  field = "winRate",
  labelKey = "trade.edge.win-rate",
  t,
}: WinRateFieldProps): ReactNode {
  return (
    <NumberField
      label={t(labelKey)}
      value={winRateText}
      error={winRateError}
      disabled={disabled}
      onChange={(text) => {
        dispatch({ type: "edit", field, text });
      }}
    />
  );
}
