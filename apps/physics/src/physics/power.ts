import { requireFinite, requirePositive } from "./guards";

export function powerFromVoltageCurrent(voltage: number, current: number): number {
  const v = requireFinite("powerFromVoltageCurrent", "voltage", voltage);
  const i = requireFinite("powerFromVoltageCurrent", "current", current);
  return v * i;
}

export function powerFromCurrentResistance(current: number, resistance: number): number {
  const i = requireFinite("powerFromCurrentResistance", "current", current);
  const r = requirePositive("powerFromCurrentResistance", "resistance", resistance);
  return i * i * r;
}

export function powerFromVoltageResistance(voltage: number, resistance: number): number {
  const v = requireFinite("powerFromVoltageResistance", "voltage", voltage);
  const r = requirePositive("powerFromVoltageResistance", "resistance", resistance);
  return (v * v) / r;
}
