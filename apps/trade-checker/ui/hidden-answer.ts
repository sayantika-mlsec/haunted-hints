// The one place that decides whether a formatted value is the hidden-answer placeholder.
// Every panel that writes a currency symbol before a number uses this guard.
import { LEARN_HIDDEN_KEY } from "../src/learn/keys";

/** true when the formatted text is the hidden-answer placeholder (see createFormatter in ./display). */
export function isHiddenAnswer(formatted: string, t: (key: string) => string): boolean {
  return formatted === t(LEARN_HIDDEN_KEY);
}

/** The currency symbol for a formatted value: "" while the value is hidden, otherwise the symbol. */
export function symbolFor(formatted: string, currencySymbol: string, t: (key: string) => string): string {
  return isHiddenAnswer(formatted, t) ? "" : currencySymbol;
}
