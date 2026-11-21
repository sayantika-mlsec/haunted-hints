// The one entry point for the UI. A pure function of raw.
import { breakEvenWinRate, findBreakEven, type BreakEvenResult, type BreakEvenWinRate } from "./break-even";
import { checkTrade } from "./check-trade";
import { computeEdge, type EdgeState } from "./edge";
import { computePosition, type PositionResult } from "./position";
import type { RuleError } from "./rule-errors";
import { computeShares, zeroSharesView, type ZeroSharesView } from "./shares";
import type { CheckedTrade, RawTradeInput } from "./trade-types";
import { evaluateWarnings, type WarningResult } from "./warnings";

export type Analysis =
  | { readonly kind: "invalid"; readonly errors: readonly RuleError[] }
  | { readonly kind: "zero-shares"; readonly trade: CheckedTrade; readonly view: ZeroSharesView }
  | {
      readonly kind: "ready";
      readonly trade: CheckedTrade;
      readonly position: PositionResult;
      readonly breakEven: BreakEvenResult;
      readonly breakEvenWinRate: BreakEvenWinRate;
      readonly warnings: readonly WarningResult[];
      readonly edge: EdgeState;
      readonly winRateError: RuleError | null;
    };

export function analyseTrade(raw: RawTradeInput): Analysis {
  let checked = checkTrade(raw);
  let winRateError: RuleError | null = null;

  if (!checked.ok) {
    const first = checked.errors[0];
    if (!checked.errors.every((e) => e.path === "$.winRate")) {
      return { kind: "invalid", errors: checked.errors };
    }
    winRateError = first;
    checked = checkTrade({ ...raw, winRate: null });
    if (!checked.ok) {
      return { kind: "invalid", errors: checked.errors };
    }
  }

  const trade = checked.trade;
  const sharesResult = computeShares(trade);
  if (!sharesResult.ok) {
    return { kind: "invalid", errors: sharesResult.errors };
  }
  if (sharesResult.shares === 0) {
    return { kind: "zero-shares", trade, view: zeroSharesView(trade) };
  }

  const outcome = computePosition(trade, sharesResult.shares, sharesResult.source);
  if (!outcome.ok) {
    return { kind: "invalid", errors: outcome.errors };
  }
  const position = outcome.position;

  const breakEven = findBreakEven({
    profile: trade.profile,
    settings: trade.settings,
    shares: position.shares,
    buyPrice: trade.buyPrice,
  });
  if (breakEven.status === "error") {
    return { kind: "invalid", errors: breakEven.errors };
  }

  return {
    kind: "ready",
    trade,
    position,
    breakEven,
    breakEvenWinRate: breakEvenWinRate(position.netTargetProfit, position.netStopLoss),
    warnings: evaluateWarnings(trade, position),
    edge: computeEdge(trade.winRate, position.netTargetProfit, position.netStopLoss),
    winRateError,
  };
}
