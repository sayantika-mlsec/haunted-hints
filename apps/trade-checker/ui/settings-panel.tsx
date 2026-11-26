import type { Dispatch, ReactNode } from "react";
import { SETTING_FIELDS } from "../src/settings";
import type { Settings } from "../src/settings";
import { WARNING_IDS } from "../src/trade-types";
import { errorText } from "./field-errors";
import type { ErrorMap } from "./field-errors";
import { NumberField } from "./fields";
import type { FormAction, FormState } from "./form-state";

export interface SettingsPanelProps {
  readonly form: FormState;
  readonly dispatch: Dispatch<FormAction>;
  readonly errors: ErrorMap;
  readonly t: (key: string) => string;
}

const SETTING_LABEL_KEYS: Readonly<Record<keyof Settings, string>> = {
  indiaBrokerage: "trade.setting.india-brokerage",
  indiaDpCharge: "trade.setting.india-dp-charge",
  usCommission: "trade.setting.us-commission",
};

export function SettingsPanel({ form, dispatch, errors, t }: SettingsPanelProps): ReactNode {
  const settingsError = errorText(errors, "$.settings", t);
  return (
    <section className="trade-group" aria-labelledby="trade-settings-title">
      <h2 id="trade-settings-title">{t("trade.app.section.settings")}</h2>
      {settingsError === null ? null : <p className="trade-field-error">{settingsError}</p>}
      {SETTING_FIELDS.map((field) => (
        <NumberField
          key={field}
          label={t(SETTING_LABEL_KEYS[field])}
          value={form.settings[field]}
          error={errorText(errors, "$.settings." + field, t)}
          onChange={(text) => {
            dispatch({ type: "edit-setting", field, text });
          }}
        />
      ))}
    </section>
  );
}

/** The five warning limits. The Check tab shows them inside a closed Details block. */
export function ThresholdsPanel({ form, dispatch, errors, t }: SettingsPanelProps): ReactNode {
  const thresholdsError = errorText(errors, "$.thresholds", t);
  return (
    <section className="trade-group" aria-labelledby="trade-thresholds-title">
      <h2 id="trade-thresholds-title">{t("trade.app.section.thresholds")}</h2>
      {thresholdsError === null ? null : <p className="trade-field-error">{thresholdsError}</p>}
      {WARNING_IDS.map((id) => (
        <NumberField
          key={id}
          label={t("trade.threshold." + id)}
          value={form.thresholds[id]}
          error={errorText(errors, "$.thresholds." + id, t)}
          onChange={(text) => {
            dispatch({ type: "edit-threshold", id, text });
          }}
        />
      ))}
    </section>
  );
}
