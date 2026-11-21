import type { Profile } from "../fees/types";
import { PROFILES } from "../fees/types";
import { isFiniteNumber } from "./finite";
import { compareDecimal, multiplyDecimal, toDecimal } from "./rounding";
import type { RuleError } from "./rule-errors";
import { checkSettings, type Settings } from "./settings";
import { WARNING_IDS, type CheckedTrade, type RawTradeInput, type Thresholds, type WarningId } from "./trade-types";

export type CheckTradeResult =
  | { readonly ok: true; readonly trade: CheckedTrade }
  | { readonly ok: false; readonly errors: readonly RuleError[] };

const PERCENT_LIMIT = 100;
const MIN_WHOLE_SHARES = 1;

function isProfile(x: unknown): x is Profile {
  return PROFILES.some((p) => p === x);
}

function isPositive(x: unknown): x is number {
  return isFiniteNumber(x) && x > 0;
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

function isPercent(x: unknown): x is number {
  return isPositive(x) && x <= PERCENT_LIMIT;
}

function isWholeShares(x: unknown): x is number {
  return isFiniteNumber(x) && x >= MIN_WHOLE_SHARES && x % 1 === 0;
}

function thresholdIsValid(id: WarningId, value: unknown): value is number {
  return id === "reward-multiple" ? isPositive(value) : isPercent(value);
}

/**
 * One pass over every field. Never throws and never changes raw.
 * Error order: market, account, buy price, stop, target, ordering rules,
 * Cost_Settings, risk percent, thresholds, shares override, win rate.
 */
export function checkTrade(raw: RawTradeInput): CheckTradeResult {
  const errors: RuleError[] = [];

  const profileValid = isProfile(raw.profile);
  if (!profileValid) errors.push({ code: "market-unknown", path: "$.profile" });

  const accountValid = isPositive(raw.account);
  if (!accountValid) errors.push({ code: "account-invalid", path: "$.account" });

  const buyValid = isPositive(raw.buyPrice);
  if (!buyValid) errors.push({ code: "buy-price-invalid", path: "$.buyPrice" });

  const stopValid = isPositive(raw.stop);
  if (!stopValid) errors.push({ code: "stop-invalid", path: "$.stop" });

  const targetValid = isPositive(raw.target);
  if (!targetValid) errors.push({ code: "target-invalid", path: "$.target" });

  if (buyValid && stopValid && !((raw.stop as number) < (raw.buyPrice as number))) {
    errors.push({ code: "stop-not-below-buy", path: "$.stop" });
  }
  if (buyValid && targetValid && !((raw.target as number) > (raw.buyPrice as number))) {
    errors.push({ code: "target-not-above-buy", path: "$.target" });
  }

  for (const error of checkSettings(raw.settings)) {
    errors.push({ code: error.code === "settings-invalid" ? "settings-invalid" : "setting-invalid", path: error.path });
  }

  const riskValid = isPercent(raw.riskPercent);
  if (!riskValid) errors.push({ code: "risk-percent-invalid", path: "$.riskPercent" });

  const thresholdsIn = raw.thresholds;
  if (!isRecord(thresholdsIn)) {
    errors.push({ code: "threshold-invalid", path: "$.thresholds" });
  } else {
    for (const id of WARNING_IDS) {
      if (!thresholdIsValid(id, thresholdsIn[id])) {
            errors.push({ code: "threshold-invalid", path: "$.thresholds." + id });
      }
    }
  }

  const overrideEmpty = raw.sharesOverride === null;
  const overrideValid = overrideEmpty || isWholeShares(raw.sharesOverride);
  if (!overrideValid) {
    errors.push({ code: "shares-override-invalid", path: "$.sharesOverride" });
  } else if (!overrideEmpty && buyValid && accountValid) {
    const cost = multiplyDecimal(toDecimal(raw.sharesOverride as number), toDecimal(raw.buyPrice as number));
    if (compareDecimal(cost, toDecimal(raw.account as number)) > 0) {
      errors.push({ code: "shares-override-exceeds-account", path: "$.sharesOverride" });
    }
  }

  const winRateEmpty = raw.winRate === null;
  const winRateValid = winRateEmpty || (isFiniteNumber(raw.winRate) && raw.winRate >= 0 && raw.winRate <= PERCENT_LIMIT);
  if (!winRateValid) errors.push({ code: "win-rate-invalid", path: "$.winRate" });

  if (errors.length > 0) return { ok: false, errors };

  const settingsIn = raw.settings as Record<string, number>;
  const settings: Settings = {
    indiaBrokerage: settingsIn.indiaBrokerage,
    indiaDpCharge: settingsIn.indiaDpCharge,
    usCommission: settingsIn.usCommission,
  };

  const thresholdsRecord = thresholdsIn as Record<string, number>;
  const thresholds: Thresholds = {
    "risk-of-account": thresholdsRecord["risk-of-account"],
    "cost-of-target-profit": thresholdsRecord["cost-of-target-profit"],
    "reward-multiple": thresholdsRecord["reward-multiple"],
    "size-of-account": thresholdsRecord["size-of-account"],
    "cost-of-risk": thresholdsRecord["cost-of-risk"],
  };

  return {
    ok: true,
    trade: {
      profile: raw.profile as Profile,
      account: raw.account as number,
      buyPrice: raw.buyPrice as number,
      stop: raw.stop as number,
      target: raw.target as number,
      settings,
      riskPercent: raw.riskPercent as number,
      thresholds,
      sharesOverride: overrideEmpty ? null : (raw.sharesOverride as number),
      winRate: winRateEmpty ? null : (raw.winRate as number),
    },
  };
}
