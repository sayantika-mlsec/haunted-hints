import type { CostError } from "./errors";

export type RuleErrorCode =
  | "market-unknown"
  | "account-invalid"
  | "buy-price-invalid"
  | "stop-invalid"
  | "target-invalid"
  | "stop-not-below-buy"
  | "target-not-above-buy"
  | "settings-invalid"
  | "setting-invalid"
  | "risk-percent-invalid"
  | "threshold-invalid"
  | "shares-override-invalid"
  | "shares-override-exceeds-account"
  | "win-rate-invalid"
  | "value-not-finite"
  | "value-too-large";

export interface RuleError {
  readonly code: RuleErrorCode;
  readonly path: string;
}

// A record keyed by RuleErrorCode fails the type check when a code is missing.
const CODE_SET: Record<RuleErrorCode, true> = {
  "market-unknown": true,
  "account-invalid": true,
  "buy-price-invalid": true,
  "stop-invalid": true,
  "target-invalid": true,
  "stop-not-below-buy": true,
  "target-not-above-buy": true,
  "settings-invalid": true,
  "setting-invalid": true,
  "risk-percent-invalid": true,
  "threshold-invalid": true,
  "shares-override-invalid": true,
  "shares-override-exceeds-account": true,
  "win-rate-invalid": true,
  "value-not-finite": true,
  "value-too-large": true,
};

export const RULE_ERROR_CODES: readonly RuleErrorCode[] = Object.keys(CODE_SET) as RuleErrorCode[];

export function ruleKey(code: RuleErrorCode): string {
  return "trade.rule." + code;
}

/**
 * After checkTrade passes, the only error calculateCosts can still return is a
 * non-finite product. Every cost error becomes value-not-finite. The path
 * $.sellPrice becomes the path of the exit; any other path stays as it is.
 */
export function fromCostErrors(errors: readonly CostError[], exit: "stop" | "target"): RuleError[] {
  return errors.map((error) => ({
    code: "value-not-finite",
    path: error.path === "$.sellPrice" ? "$." + exit : error.path,
  }));
}
