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

/** The class on the element that holds the hidden-answer label. The stylesheet makes it small and lets it wrap. */
export const HIDDEN_CLASS = "trade-hidden";

/** The class list of an element that holds a formatted value: the base class, plus the hidden class while the value is hidden. */
export function valueClass(base: string, formatted: string, t: (key: string) => string): string {
  return isHiddenAnswer(formatted, t) ? base + " " + HIDDEN_CLASS : base;
}

/**
 * A sentence template for a placeholder that may be hidden. While the value is hidden, the percent sign or the R
 * that follows the placeholder is left out, so the label stands alone in the sentence.
 */
export function sentenceFor(template: string, name: string, hidden: boolean): string {
  return hidden ? template.replace(new RegExp("\\{" + name + "\\}[%R]", "g"), "{" + name + "}") : template;
}
