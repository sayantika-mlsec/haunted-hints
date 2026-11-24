import { floorCents, toDecimal, wholeToNumber } from "../rounding";

/**
 * Win_Basis_Points from a win rate in percent.
 * The percent is cut off to a whole step of one hundredth of a percent, never rounded to nearest.
 * Example: 55.559 has digits 55559 and scale 3, so 55559 * 100 / 1000 = 5555.9, cut off to 5555.
 */
export function winBasisPoints(percent: number): number {
  return wholeToNumber(floorCents(toDecimal(percent)));
}
