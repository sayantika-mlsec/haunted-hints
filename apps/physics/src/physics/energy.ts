import { requireFinite } from "./guards";

export function energyKwh(powerWatts: number, hours: number): number {
  const p = requireFinite("energyKwh", "powerWatts", powerWatts);
  const t = requireFinite("energyKwh", "hours", hours);
  return (p * t) / 1000;
}

export function costOfEnergy(kwh: number, tariff: number): number {
  const e = requireFinite("costOfEnergy", "kwh", kwh);
  const rate = requireFinite("costOfEnergy", "tariff", tariff);
  return e * rate;
}
