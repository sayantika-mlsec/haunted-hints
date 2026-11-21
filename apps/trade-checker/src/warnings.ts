// The five Warnings. Warnings 1 and 4 compare exact decimals by cross
// multiplication. Warnings 2, 3 and 5 compare doubles with no rounding.
// Every comparison is strict, so a value equal to its threshold does not fire.
import type { PositionResult } from "./position";
import { compareDecimal, multiplyDecimal, subtractDecimal, toDecimal } from "./rounding";
import { WARNING_IDS, type CheckedTrade, type WarningId } from "./trade-types";

export interface WarningResult {
  readonly id: WarningId;
  readonly fired: boolean;
  readonly observed: number; // percent, or R for reward-multiple
  readonly threshold: number;
}

const PERCENT = 100;

/** left x 100 > threshold x account, as exact decimals. */
function percentOverAccount(amount: ReturnType<typeof toDecimal>, threshold: number, account: number): boolean {
  const left = multiplyDecimal(amount, toDecimal(PERCENT));
  const right = multiplyDecimal(toDecimal(threshold), toDecimal(account));
  return compareDecimal(left, right) > 0;
}

export function evaluateWarnings(trade: CheckedTrade, position: PositionResult): readonly WarningResult[] {
  const { thresholds, account } = trade;
  const shares = toDecimal(position.shares);

  // Warning 1: shares x (buyPrice - stop) x 100 > threshold x account.
  const lossPerShare = subtractDecimal(toDecimal(trade.buyPrice), toDecimal(trade.stop));
  const riskFired = percentOverAccount(multiplyDecimal(shares, lossPerShare), thresholds["risk-of-account"], account);

  // Warning 4: shares x buyPrice x 100 > threshold x account.
  const sizeFired = percentOverAccount(
    multiplyDecimal(shares, toDecimal(trade.buyPrice)),
    thresholds["size-of-account"],
    account,
  );

  const observed: Readonly<Record<WarningId, number>> = {
    "risk-of-account": (position.priceRisk / account) * PERCENT,
    "cost-of-target-profit": (position.atTarget.roundTripTotal / position.grossTargetProfit) * PERCENT,
    "reward-multiple": position.rMultiple,
    "size-of-account": (position.positionValue / account) * PERCENT,
    "cost-of-risk": (position.atStop.roundTripTotal / position.priceRisk) * PERCENT,
  };

  const fired: Readonly<Record<WarningId, boolean>> = {
    "risk-of-account": riskFired,
    "cost-of-target-profit": observed["cost-of-target-profit"] > thresholds["cost-of-target-profit"],
    "reward-multiple": observed["reward-multiple"] < thresholds["reward-multiple"],
    "size-of-account": sizeFired,
    "cost-of-risk": observed["cost-of-risk"] > thresholds["cost-of-risk"],
  };

  return WARNING_IDS.map((id) => ({
    id,
    fired: fired[id],
    observed: observed[id],
    threshold: thresholds[id],
  }));
}
