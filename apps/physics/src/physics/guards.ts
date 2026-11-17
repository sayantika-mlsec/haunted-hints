export function isFiniteNumber(x: unknown): x is number {
  return typeof x === "number" && Math.abs(x) < Infinity;
}

export function requireFinite(fn: string, arg: string, value: unknown): number {
  if (!isFiniteNumber(value)) {
    throw new RangeError(`${fn}: argument "${arg}" must be a finite number`);
  }
  return value;
}

export function requirePositive(fn: string, arg: string, value: unknown): number {
  const v = requireFinite(fn, arg, value);
  if (!(v > 0)) {
    throw new RangeError(`${fn}: argument "${arg}" must be greater than 0`);
  }
  return v;
}
