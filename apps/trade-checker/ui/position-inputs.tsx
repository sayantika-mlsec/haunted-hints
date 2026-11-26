import type { Dispatch, ReactNode } from "react";
import { displayNumber, parseAnswer } from "skeleton";
import { PROFILES } from "../fees/types";
import { fillTemplate } from "../src/learn/templates";
import { rewardInR, stopBelowBuyPercent } from "../src/price-hints";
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
  /** True when the stop is too tight. The reward-in-R hint is a multiple of 1R, so it is not shown then. */
  readonly stopTooTight?: boolean;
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

function readNumber(text: string): number | null {
  const parsed = parseAnswer(text);
  return parsed.ok ? parsed.value : null;
}

/** The stop and target hints. Each is null unless its figure exists and is above 0. */
function priceHints(
  form: FormState,
  stopTooTight: boolean,
  t: (key: string) => string,
): Readonly<Partial<Record<TextField, string>>> {
  const buy = readNumber(form.buyPrice);
  const stop = readNumber(form.stop);
  const target = readNumber(form.target);
  const hints: Partial<Record<TextField, string>> = {};
  if (buy !== null && stop !== null) {
    const percent = stopBelowBuyPercent(buy, stop);
    if (percent !== null && percent > 0) {
      hints.stop = fillTemplate(t("trade.hint.stop"), { percent: displayNumber(percent, 2) });
    }
  }
  if (!stopTooTight && buy !== null && stop !== null && target !== null) {
    const reward = rewardInR(buy, stop, target);
    if (reward !== null && reward > 0) {
      hints.target = fillTemplate(t("trade.hint.target"), { reward: displayNumber(reward, 2) });
    }
  }
  return hints;
}

export function PositionInputs({
  form,
  dispatch,
  errors,
  t,
  started,
  stopTooTight = false,
}: PositionInputsProps): ReactNode {
  const hints = priceHints(form, stopTooTight, t);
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
          hint={hints[row.field] ?? null}
          onChange={(text) => {
            dispatch({ type: "edit", field: row.field, text });
          }}
        />
      ))}
    </div>
  );
}
