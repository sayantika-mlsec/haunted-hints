import { parseAnswer } from "skeleton";
import { SETTING_FIELDS } from "../src/settings";
import type { Settings } from "../src/settings";
import { WARNING_IDS } from "../src/trade-types";
import type { RawTradeInput, WarningId } from "../src/trade-types";
import type { FormState } from "./form-state";

/** Required field: a number, or NaN when empty or not a number. */
function required(text: string): number {
  const result = parseAnswer(text);
  return result.ok ? result.value : Number.NaN;
}

/** Optional field: null when empty, NaN when the text is not a number. */
function optional(text: string): number | null {
  const result = parseAnswer(text);
  if (result.ok) return result.value;
  return result.reason === "empty-input" ? null : Number.NaN;
}

/** Turns the form text into the untrusted input of the Trade_Logic. Bengali digits become 0-9 in parseAnswer. */
export function toRaw(form: FormState): RawTradeInput {
  const settings = {} as Record<keyof Settings, number>;
  for (const field of SETTING_FIELDS) settings[field] = required(form.settings[field]);
  const thresholds = {} as Record<WarningId, number>;
  for (const id of WARNING_IDS) thresholds[id] = required(form.thresholds[id]);
  return {
    profile: form.profile,
    account: required(form.account),
    buyPrice: required(form.buyPrice),
    stop: required(form.stop),
    target: required(form.target),
    settings,
    riskPercent: required(form.riskPercent),
    thresholds,
    sharesOverride: optional(form.sharesOverride),
    winRate: optional(form.winRate),
  };
}

/** The same input with the Simulate tab win rate in place of the Edge win rate, so the one existing check judges it. */
export function toSimRaw(form: FormState): RawTradeInput {
  return { ...toRaw(form), winRate: optional(form.simWinRate) };
}
