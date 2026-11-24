import { displayNumber } from "skeleton";

export type Formatter = (value: number, decimals: number) => string;

/** Formats a number for display. A text in the hidden set is replaced by the hidden label. */
export function createFormatter(hidden: ReadonlySet<string>, hiddenLabel: string): Formatter {
  return (value, decimals) => {
    const text = displayNumber(value, decimals);
    return hidden.has(text) ? hiddenLabel : text;
  };
}
export interface SignedText {
  /** "-" or the Unicode minus when the text is a negative number, otherwise "". */
  readonly sign: string;
  /** The text without its sign. */
  readonly digits: string;
}
const SIGNED_NUMBER = /^(-|\u2212)(\d.*)$/;
/** Splits a leading minus off a formatted number. Any other text, such as the hidden-answer placeholder, comes back unchanged with no sign. */
export function splitSign(text: string): SignedText {
  const match = SIGNED_NUMBER.exec(text);
  return match === null ? { sign: "", digits: text } : { sign: match[1], digits: match[2] };
}
