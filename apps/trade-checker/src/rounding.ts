// Rounding_Module: the only place any rounding happens.
// It applies the two US fee rules (ceiling to the cent, then a minimum and a
// maximum in whole cents) with BigInt arithmetic on decimal digits. Rates,
// minima and maxima are passed in by the callers, so this module holds no rate.

/** A non-negative decimal number: units divided by 10 to the power scale. */
export interface Decimal {
  readonly units: bigint;
  readonly scale: bigint;
}

/** The one scale constant: cents in a dollar. */
export const CENTS_PER_DOLLAR = 100;
const CENTS_PER_DOLLAR_BIG = 100n;

/** The SEC rate is dollars per 1,000,000 dollars of value. */
export const PER_MILLION_POWER = 6n;

const TEN = 10n;
const ZERO = 0n;

/**
 * Reads the shortest decimal text of a double as an exact scaled integer.
 * Example: 1.5e-7 has the text "1.5e-7", so the digits are 15 and the scale is 1 + 7 = 8.
 */
export function toDecimal(x: number): Decimal {
  if (typeof x !== "number" || x - x !== 0 || x < 0) {
    throw new RangeError("decimal-out-of-domain");
  }
  const text = String(x);
  const e = text.indexOf("e");
  const mantissa = e < 0 ? text : text.slice(0, e);
  const exponent = e < 0 ? ZERO : BigInt(text.slice(e + 1));
  const point = mantissa.indexOf(".");
  const whole = point < 0 ? mantissa : mantissa.slice(0, point);
  const fraction = point < 0 ? "" : mantissa.slice(point + 1);
  let units = BigInt(whole + fraction);
  let scale = BigInt(fraction.length) - exponent;
  if (scale < ZERO) {
    units = units * TEN ** -scale;
    scale = ZERO;
  }
  return { units, scale };
}

/** Exact product of two decimals. */
export function multiplyDecimal(a: Decimal, b: Decimal): Decimal {
  return { units: a.units * b.units, scale: a.scale + b.scale };
}

/**
 * Least whole number of cents c with c / 100 >= amount / 10^divisorPower.
 * A value that is already a whole number of cents is not raised.
 */
export function ceilCents(amount: Decimal, divisorPower: bigint): bigint {
  const d = TEN ** (amount.scale + divisorPower);
  return (amount.units * CENTS_PER_DOLLAR_BIG + d - 1n) / d;
}

/** Cents count of an amount that must be a whole number of cents. */
export function exactCents(amount: Decimal): bigint {
  const d = TEN ** amount.scale;
  const scaled = amount.units * CENTS_PER_DOLLAR_BIG;
  if (scaled % d !== ZERO) {
    throw new RangeError("cents-not-whole");
  }
  return scaled / d;
}

/** Converts cents to a double with one rounding only, through decimal text. */
export function centsToDollars(cents: bigint): number {
  const whole = cents / CENTS_PER_DOLLAR_BIG;
  const rest = cents % CENTS_PER_DOLLAR_BIG;
  return +(whole.toString() + "." + rest.toString().padStart(2, "0"));
}

export function secFeeCents(shares: number, sellPrice: number, ratePerMillion: number, minimum: number): bigint {
  const amount = multiplyDecimal(multiplyDecimal(toDecimal(shares), toDecimal(sellPrice)), toDecimal(ratePerMillion));
  const raised = ceilCents(amount, PER_MILLION_POWER);
  const floor = exactCents(toDecimal(minimum));
  return raised < floor ? floor : raised;
}

export function finraFeeCents(shares: number, ratePerShare: number, minimum: number, maximum: number): bigint {
  const amount = multiplyDecimal(toDecimal(shares), toDecimal(ratePerShare));
  const raised = ceilCents(amount, ZERO);
  const low = exactCents(toDecimal(minimum));
  const high = exactCents(toDecimal(maximum));
  return raised < low ? low : raised > high ? high : raised;
}

export function secFeeDollars(shares: number, sellPrice: number, ratePerMillion: number, minimum: number): number {
  return centsToDollars(secFeeCents(shares, sellPrice, ratePerMillion, minimum));
}

export function finraFeeDollars(shares: number, ratePerShare: number, minimum: number, maximum: number): number {
  return centsToDollars(finraFeeCents(shares, ratePerShare, minimum, maximum));
}
