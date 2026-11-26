import type { Dispatch, ReactNode } from "react";
import { PROFILES } from "../fees/types";
import { InstrumentChips, US_PROFILE } from "./market-toggle";
import { errorText } from "./field-errors";
import type { ErrorMap } from "./field-errors";
import { NumberField } from "./fields";
import type { FormAction, FormState, TextField } from "./form-state";

export interface PositionInputsProps {
  readonly form: FormState;
  readonly dispatch: Dispatch<FormAction>;
  readonly errors: ErrorMap;
  readonly t: (key: string) => string;
  /** True while a lesson runs. The chips are disabled then, as the header toggle is. */
  readonly started: boolean;
}

interface NumberRow {
  readonly field: TextField;
  readonly path: string;
  readonly labelKey: string;
}

const ROWS: readonly NumberRow[] = [
  { field: "account", path: "$.account", labelKey: "trade.field.account" },
  { field: "buyPrice", path: "$.buyPrice", labelKey: "trade.field.buy-price" },
  { field: "stop", path: "$.stop", labelKey: "trade.field.stop" },
  { field: "target", path: "$.target", labelKey: "trade.field.target" },
  { field: "sharesOverride", path: "$.sharesOverride", labelKey: "trade.field.shares-override" },
  { field: "riskPercent", path: "$.riskPercent", labelKey: "trade.field.risk-percent" },
];

export function PositionInputs({ form, dispatch, errors, t, started }: PositionInputsProps): ReactNode {
  return (
    <div className="trade-group">
      <InstrumentChips
        profile={PROFILES.find((id) => id === form.profile) ?? US_PROFILE}
        disabled={started}
        onSelect={(profile) => {
          dispatch({ type: "edit", field: "profile", text: profile });
        }}
        t={t}
      />
      {ROWS.map((row) => (
        <NumberField
          key={row.field}
          label={t(row.labelKey)}
          value={form[row.field]}
          error={errorText(errors, row.path, t)}
          onChange={(text) => {
            dispatch({ type: "edit", field: row.field, text });
          }}
        />
      ))}
    </div>
  );
}
