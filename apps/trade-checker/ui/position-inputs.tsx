import type { Dispatch, ReactNode } from "react";
import { displayNumber, parseAnswer } from "skeleton";
import { PROFILES } from "../fees/types";
import { fillTemplate } from "../src/learn/templates";
import { CURRENCY_KEY } from "../src/currency";
import { rewardInR, stopBelowBuyPercent } from "../src/price-hints";
import { InstrumentRow, US_PROFILE } from "./market-toggle";
import { errorText } from "./field-errors";
import type { ErrorMap } from "./field-errors";
import { NumberField } from "./fields";
import { RiskSlider } from "./sliders";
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

/** The four price rows the Stage shows. */
const ROWS: readonly NumberRow[] = [
  { field: "account", path: "$.account", labelKey: "trade.field.account" },
  { field: "buyPrice", path: "$.buyPrice", labelKey: "trade.field.buy-price" },
  { field: "stop", path: "$.stop", labelKey: "trade.field.stop" },
  { field: "target", path: "$.target", labelKey: "trade.field.target" },
];

/** The two rows that sit in the More inputs block, in order: the Risk number box, then the Shares override. */
const MORE_ROWS: readonly NumberRow[] = [
  { field: "riskPercent", path: "$.riskPercent", labelKey: "trade.field.risk-percent" },
  { field: "sharesOverride", path: "$.sharesOverride", labelKey: "trade.field.shares-override" },
];

const SHARES_NOTE_KEY = "trade.risk.shares-box-note";
/** The money rows. They show the currency symbol inside the box; shares and risk do not. */
const PRICE_FIELDS: ReadonlySet<TextField> = new Set<TextField>(["account", "buyPrice", "stop", "target"]);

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
  const profile = PROFILES.find((id) => id === form.profile) ?? US_PROFILE;
  const symbol = t(CURRENCY_KEY[profile]);
  const note = form.sharesOverride.trim() === "" ? null : t(SHARES_NOTE_KEY);
  return (
    <div className="trade-group">
      <InstrumentRow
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
          symbol={PRICE_FIELDS.has(row.field) ? symbol : undefined}
          onChange={(text) => {
            dispatch({ type: "edit", field: row.field, text });
          }}
        />
      ))}
      <RiskSlider
        label={t("trade.field.risk-percent")}
        text={form.riskPercent}
        disabled={started}
        note={note}
        onMove={(text) => {
          dispatch({ type: "edit", field: "riskPercent", text });
        }}
      />
    </div>
  );
}

export interface MoreInputsProps {
  readonly form: FormState;
  readonly dispatch: Dispatch<FormAction>;
  readonly errors: ErrorMap;
  readonly t: (key: string) => string;
}

/** The Risk number box and the Shares override row. They sit in the More inputs block. */
export function MoreInputs({ form, dispatch, errors, t }: MoreInputsProps): ReactNode {
  const note = form.sharesOverride.trim() === "" ? null : t(SHARES_NOTE_KEY);
  return (
    <div className="trade-group">
      {MORE_ROWS.map((row) => (
        <NumberField
          key={row.field}
          label={t(row.labelKey)}
          value={form[row.field]}
          error={errorText(errors, row.path, t)}
          reserveError={row.field === "riskPercent"}
          note={row.field === "riskPercent" ? note : null}
          onChange={(text) => {
            dispatch({ type: "edit", field: row.field, text });
          }}
        />
      ))}
    </div>
  );
}
