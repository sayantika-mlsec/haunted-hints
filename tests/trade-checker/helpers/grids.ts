import type { Settings } from "../../../apps/trade-checker/src/settings";

// Grid constants are integer literals. A fractional value is an integer divided
// by a named divisor, so no decimal literal is ever written here.
export const PRICE_DIVISOR = 4; // prices are integer / 4: 0.25, 2.25, 32.5, ...
export const SETTING_DIVISOR = 2; // settings are integer / 2
export const SHARE_COUNTS = [1, 3, 7, 40, 250, 1000, 60000, 1200000];
export const BUY_NUMERATORS = [1, 9, 130, 4000];
export const SELL_NUMERATORS = [2, 11, 130, 5000];
// Each row is [indiaBrokerage, indiaDpCharge, usCommission] before the divisor.
export const SETTINGS_ROWS = [
  [0, 0, 0],
  [5, 40, 3],
  [66, 7, 12],
];
export const BAD_NUMBERS: readonly unknown[] = [0 / 0, Infinity, -Infinity, 0, -1, "5", null, undefined];

/** A price on the grid: the numerator divided by PRICE_DIVISOR. */
export function gridPrice(numerator: number): number {
  return numerator / PRICE_DIVISOR;
}

/** Settings from one row of SETTINGS_ROWS, each field divided by SETTING_DIVISOR. */
export function gridSettings(row: readonly number[]): Settings {
  const [indiaBrokerage, indiaDpCharge, usCommission] = row;
  return {
    indiaBrokerage: (indiaBrokerage as number) / SETTING_DIVISOR,
    indiaDpCharge: (indiaDpCharge as number) / SETTING_DIVISOR,
    usCommission: (usCommission as number) / SETTING_DIVISOR,
  };
}
