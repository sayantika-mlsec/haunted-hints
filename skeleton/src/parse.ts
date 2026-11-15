export type ParseResult =
  | { ok: true; value: number }
  | { ok: false; reason: "empty-input" | "not-a-number" | "out-of-range" };

const WS = new Set([" ", "\t", "\r", "\n"]);
const MAX_LENGTH = 64;
// Sign, mantissa with at least one digit, optional exponent.
const NUMBER_FORM = /^[+-]?(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/;

/** Trims space, tab, carriage return and line feed only. */
export function trimWs(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && WS.has(text[start] as string)) start += 1;
  while (end > start && WS.has(text[end - 1] as string)) end -= 1;
  return text.slice(start, end);
}

function convertBengaliDigits(text: string): string {
  return text.replace(/[\u09E6-\u09EF]/g, (ch) =>
    String(ch.charCodeAt(0) - 0x09e6),
  );
}

/** Reads number text. Applies no rounding. */
export function parseAnswer(text: string): ParseResult {
  const trimmed = trimWs(convertBengaliDigits(text));
  if (trimmed.length === 0) return { ok: false, reason: "empty-input" };
  if (trimmed.length > MAX_LENGTH || !NUMBER_FORM.test(trimmed)) {
    return { ok: false, reason: "not-a-number" };
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return { ok: false, reason: "out-of-range" };
  return { ok: true, value };
}

/**
 * Display text of a number, rounded half away from zero on its exact double
 * value. For display only; never used for checking.
 */
export function displayNumber(value: number, decimals: number): string {
  if (!Number.isFinite(value)) {
    throw new RangeError("displayNumber: value must be finite");
  }
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 20) {
    throw new RangeError("displayNumber: decimals must be an integer 0 to 20");
  }
  const magnitude = Math.abs(value);
  let body: string;
  if (magnitude >= 1e21) {
    body = BigInt(magnitude).toString();
    if (decimals > 0) body += "." + "0".repeat(decimals);
  } else {
    // toFixed picks the larger n on an exact tie, which is away from zero
    // for a magnitude.
    body = magnitude.toFixed(decimals);
  }
  const isZero = /^[0.]*$/.test(body);
  return value < 0 && !isZero ? "-" + body : body;
}
