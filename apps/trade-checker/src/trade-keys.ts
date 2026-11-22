import { LEARN_STATIC_KEYS } from "./learn/keys";
import { MINIMAL_KEYS } from "./learn/minimal";
import { RULE_ERROR_CODES, ruleKey } from "./rule-errors";

// Key names only. The texts come from the catalogues.
export const TRADE_UI_KEYS: readonly string[] = [
  ...RULE_ERROR_CODES.map(ruleKey),
  "trade.currency.inr",
  "trade.currency.usd",
  ...Object.values(MINIMAL_KEYS),
  ...LEARN_STATIC_KEYS,
];
