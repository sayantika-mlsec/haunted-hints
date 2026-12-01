// The rounding difference: how far the displayed total is from the sum of the displayed parts.
// The shown texts come from displayNumber. Their digits are added as whole numbers of the last
// decimal place, so the sum has no floating point error. No rounding call is made here.
import { displayNumber } from "skeleton";

const MINUS = "-";

/** The displayed text of a number as a whole number of units of the last decimal place. */
function shownUnits(value: number, decimals: number): bigint {
  const text = displayNumber(value, decimals);
  const negative = text.startsWith(MINUS);
  const digits = BigInt((negative ? text.slice(1) : text).replace(".", ""));
  return negative ? -digits : digits;
}

/** A whole number of units of the last decimal place, as a number: units / 10^decimals, from its decimal text. */
function unitsToNumber(units: bigint, decimals: number): number {
  const negative = units < 0n;
  const digits = (negative ? -units : units).toString().padStart(decimals + 1, "0");
  const cut = digits.length - decimals;
  const text = decimals === 0 ? digits : digits.slice(0, cut) + "." + digits.slice(cut);
  return negative ? -+text : +text;
}

/**
 * Displayed total minus the sum of the displayed signed parts, at `decimals` decimal places.
 * The total and the parts are the unrounded numbers. A subtracted part is passed with its minus sign.
 * Zero when the shown parts add up to the shown total.
 */
export function roundingDifference(total: number, parts: readonly number[], decimals: number): number {
  let sum = 0n;
  for (const part of parts) {
    sum += shownUnits(part, decimals);
  }
  return unitsToNumber(shownUnits(total, decimals) - sum, decimals);
}
