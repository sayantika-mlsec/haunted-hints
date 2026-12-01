import { STARTING_EXAMPLE, STARTING_SHARES_OVERRIDE, DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../src/defaults";
import { DEFAULT_SETTINGS, SETTING_FIELDS } from "../src/settings";
import type { Settings } from "../src/settings";
import { WARNING_IDS } from "../src/trade-types";
import type { WarningId } from "../src/trade-types";
import { DEFAULT_CHECK_LENGTH, DEFAULT_TRADES_PER_RUN } from "../src/simulator/constants";

/** The text of every input, plus whether the user has changed any input. */
export interface FormState {
  readonly profile: string;
  readonly account: string;
  readonly buyPrice: string;
  readonly stop: string;
  readonly target: string;
  readonly sharesOverride: string;
  readonly riskPercent: string;
  readonly thresholds: Readonly<Record<WarningId, string>>;
  readonly settings: Readonly<Record<keyof Settings, string>>;
  readonly winRate: string;
  /** the win rate of the Simulate tab, kept apart from the Edge win rate */
  readonly simWinRate: string;
  readonly simTrades: string;
  readonly simStreak: string;
  /** number of Run again presses; feeds the seed */
  readonly seedCounter: number;
  /** false until any input edit, slider move, or market change */
  readonly touched: boolean;
}

export type TextField =
  | "profile"
  | "account"
  | "buyPrice"
  | "stop"
  | "target"
  | "sharesOverride"
  | "riskPercent"
  | "winRate"
  | "simWinRate"
  | "simTrades"
  | "simStreak";

export type FormAction =
  | { readonly type: "edit"; readonly field: TextField; readonly text: string }
  | { readonly type: "edit-threshold"; readonly id: WarningId; readonly text: string }
  | { readonly type: "edit-setting"; readonly field: keyof Settings; readonly text: string }
  | { readonly type: "move-slider"; readonly field: "stop" | "target"; readonly text: string }
  | { readonly type: "language" }
  | { readonly type: "run-again" }
  | { readonly type: "reset" };

export function initialForm(): FormState {
  const thresholds = {} as Record<WarningId, string>;
  for (const id of WARNING_IDS) thresholds[id] = String(DEFAULT_THRESHOLDS[id]);
  const settings = {} as Record<keyof Settings, string>;
  for (const field of SETTING_FIELDS) settings[field] = String(DEFAULT_SETTINGS[field]);
  return {
    profile: STARTING_EXAMPLE.profile,
    account: String(STARTING_EXAMPLE.account),
    buyPrice: String(STARTING_EXAMPLE.buyPrice),
    stop: String(STARTING_EXAMPLE.stop),
    target: String(STARTING_EXAMPLE.target),
    sharesOverride: String(STARTING_SHARES_OVERRIDE),
    riskPercent: String(DEFAULT_RISK_PERCENT),
    thresholds,
    settings,
    winRate: "",
    simWinRate: "",
    simTrades: String(DEFAULT_TRADES_PER_RUN),
    simStreak: String(DEFAULT_CHECK_LENGTH),
    seedCounter: 0,
    touched: false,
  };
}

export function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "edit":
    case "move-slider":
      return { ...state, [action.field]: action.text, touched: true };
    case "edit-threshold":
      return { ...state, thresholds: { ...state.thresholds, [action.id]: action.text }, touched: true };
    case "edit-setting":
      return { ...state, settings: { ...state.settings, [action.field]: action.text }, touched: true };
    case "language":
      // A language change is not an edit.
      return state;
    case "run-again":
      return { ...state, seedCounter: state.seedCounter + 1 };
    case "reset":
      return initialForm();
  }
}
