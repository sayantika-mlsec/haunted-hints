import type { Profile } from "../fees/types";
import { ASSUMPTIONS, RULE_ASSUMPTION_IDS } from "./assumptions";

type RuleAssumptionId = (typeof RULE_ASSUMPTION_IDS)[number];

export const CURRENCY_SYMBOL: Readonly<Record<Profile, string>> = {
  "india-stock-delivery": "₹",
  "india-etf-delivery": "₹",
  "us-stock-etf": "$",
};

export const CURRENCY_KEY: Readonly<Record<Profile, string>> = {
  "india-stock-delivery": "trade.currency.inr",
  "india-etf-delivery": "trade.currency.inr",
  "us-stock-etf": "trade.currency.usd",
};

const RULE_PROFILE: Readonly<Record<RuleAssumptionId, Profile>> = {
  "us-sec-fee-rounding": "us-stock-etf",
  "us-finra-fee-rounding": "us-stock-etf",
  "india-etf-dp-no-discount": "india-etf-delivery",
};

// Assumption keys that apply to one Profile: its rate items, then its rule items.
export function ASSUMPTION_APPLIES(profile: Profile): string[] {
  const prefix = profile + ".";
  const keys: string[] = [];
  for (const item of ASSUMPTIONS) {
    if (item.kind === "rate") {
      if (item.id.startsWith(prefix)) keys.push(item.key);
    } else if (RULE_PROFILE[item.id as RuleAssumptionId] === profile) {
      keys.push(item.key);
    }
  }
  return keys;
}
