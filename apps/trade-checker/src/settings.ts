import type { CostError } from "./errors";
import { isFiniteNumber } from "./finite";
import { rateOf, type RateId } from "./rate-lookup";

export interface Settings {
  readonly indiaBrokerage: number; // rupees per executed order, each side
  readonly indiaDpCharge: number; // rupees per sale
  readonly usCommission: number; // dollars per executed order, each side
}

export const SETTING_FIELDS = ["indiaBrokerage", "indiaDpCharge", "usCommission"] as const;

// Ids only. The default value of each setting is read from the rate file.
export const SETTING_GROUPS: Readonly<Record<keyof Settings, readonly RateId[]>> = {
  indiaBrokerage: [
    "india-stock-delivery.buy.brokerage",
    "india-stock-delivery.sell.brokerage",
    "india-etf-delivery.buy.brokerage",
    "india-etf-delivery.sell.brokerage",
  ],
  indiaDpCharge: ["india-stock-delivery.sell.dp-charge", "india-etf-delivery.sell.dp-charge"],
  usCommission: ["us-stock-etf.buy.commission", "us-stock-etf.sell.commission"],
};

export const DEFAULT_SETTINGS: Settings = {
  indiaBrokerage: rateOf(SETTING_GROUPS.indiaBrokerage[0]).value,
  indiaDpCharge: rateOf(SETTING_GROUPS.indiaDpCharge[0]).value,
  usCommission: rateOf(SETTING_GROUPS.usCommission[0]).value,
};

export function checkSettings(settings: unknown): CostError[] {
  if (typeof settings !== "object" || settings === null || Array.isArray(settings)) {
    return [{ code: "settings-invalid", path: "$.settings" }];
  }
  const record = settings as Record<string, unknown>;
  const errors: CostError[] = [];
  for (const field of SETTING_FIELDS) {
    const value = record[field];
    if (!isFiniteNumber(value) || value < 0) {
      errors.push({ code: "setting-invalid", path: "$.settings." + field });
    }
  }
  return errors;
}
