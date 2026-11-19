// A finite number is a number whose difference with itself is zero.
// NaN, Infinity and -Infinity give NaN here, so they are rejected.
export function isFiniteNumber(x: unknown): x is number {
  return typeof x === "number" && x - x === 0;
}
