import type { Dispatch, ReactNode } from "react";
import { PROFILES } from "../fees/types";
import { errorText } from "./field-errors";
import type { ErrorMap } from "./field-errors";
import { NumberField, SelectField } from "./fields";
import type { FormAction, FormState, TextField } from "./form-state";

export interface PositionInputsProps {
  readonly form: FormState;
  readonly dispatch: Dispatch<FormAction>;
  readonly errors: ErrorMap;
  readonly t: (key: string) => string;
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

export function PositionInputs({ form, dispatch, errors, t }: PositionInputsProps): ReactNode {
  const options = PROFILES.map((id) => ({ value: id, label: t("trade.market." + id) }));
  return (
    <div className="trade-group">
      <SelectField
        label={t("trade.field.market")}
        value={form.profile}
        options={options}
        error={errorText(errors, "$.profile", t)}
        onChange={(value) => {
          dispatch({ type: "edit", field: "profile", text: value });
        }}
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
