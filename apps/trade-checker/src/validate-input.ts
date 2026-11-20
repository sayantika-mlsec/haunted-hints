import type { Profile } from "../fees/types";
import { PROFILES } from "../fees/types";
import type { CostError } from "./errors";
import { isFiniteNumber } from "./finite";
import { checkSettings, type Settings } from "./settings";

export interface CheckedInput {
  readonly profile: Profile;
  readonly settings: Settings;
  readonly shares: number;
  readonly buyPrice: number;
  readonly sellPrice: number;
}

function isProfile(x: unknown): x is Profile {
  return PROFILES.some((p) => p === x);
}

function isPositive(x: unknown): x is number {
  return isFiniteNumber(x) && x > 0;
}

// One pass, in argument order. All errors are collected.
export function checkInputs(
  profile: unknown,
  settings: unknown,
  shares: unknown,
  buyPrice: unknown,
  sellPrice: unknown,
): { ok: true; input: CheckedInput } | { ok: false; errors: CostError[] } {
  const errors: CostError[] = [];

  if (!isProfile(profile)) {
    errors.push({ code: "profile-unknown", path: "$.profile" });
  }

  for (const error of checkSettings(settings)) {
    errors.push(error);
  }

  const sharesValid = isPositive(shares);
  if (!sharesValid) {
    errors.push({ code: "shares-invalid", path: "$.shares" });
  }

  const buyValid = isPositive(buyPrice);
  if (!buyValid) {
    errors.push({ code: "buy-price-invalid", path: "$.buyPrice" });
  } else if (sharesValid && !isFiniteNumber(shares * buyPrice)) {
    errors.push({ code: "value-not-finite", path: "$.buyPrice" });
  }

  const sellValid = isPositive(sellPrice);
  if (!sellValid) {
    errors.push({ code: "sell-price-invalid", path: "$.sellPrice" });
  } else if (sharesValid && !isFiniteNumber(shares * sellPrice)) {
    errors.push({ code: "value-not-finite", path: "$.sellPrice" });
  }

  if (errors.length > 0 || !isProfile(profile) || !sharesValid || !buyValid || !sellValid) {
    return { ok: false, errors };
  }

  const record = settings as Record<keyof Settings, number>;
  return {
    ok: true,
    input: {
      profile,
      settings: {
        indiaBrokerage: record.indiaBrokerage,
        indiaDpCharge: record.indiaDpCharge,
        usCommission: record.usCommission,
      },
      shares,
      buyPrice,
      sellPrice,
    },
  };
}
