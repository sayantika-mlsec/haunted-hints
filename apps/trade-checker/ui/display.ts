import { displayNumber } from "skeleton";

export type Formatter = (value: number, decimals: number) => string;

/** Formats a number for display. A text in the hidden set is replaced by the hidden label. */
export function createFormatter(hidden: ReadonlySet<string>, hiddenLabel: string): Formatter {
  return (value, decimals) => {
    const text = displayNumber(value, decimals);
    return hidden.has(text) ? hiddenLabel : text;
  };
}
