import { requireFinite, requirePositive } from "./guards";

export function ohmCurrent(voltage: number, resistance: number): number {
  const v = requireFinite("ohmCurrent", "voltage", voltage);
  const r = requirePositive("ohmCurrent", "resistance", resistance);
  return v / r;
}

export function ohmVoltage(current: number, resistance: number): number {
  const i = requireFinite("ohmVoltage", "current", current);
  const r = requirePositive("ohmVoltage", "resistance", resistance);
  return i * r;
}

export function ohmResistance(voltage: number, current: number): number {
  const v = requireFinite("ohmResistance", "voltage", voltage);
  const i = requireFinite("ohmResistance", "current", current);
  if (i === 0) {
    throw new RangeError('ohmResistance: argument "current" must not be 0');
  }
  return v / i;
}
