// The position outputs for one trade: price risk, gross and net profit at the
// target, net loss at the stop, and the R-multiple. The costs of each exit
// come from one calculateCosts call each. This file holds no cost formula and
// reads no rate.
import { calculateCosts, type ChargeLine } from "./costs";
import { isFiniteNumber } from "./finite";
import { fromCostErrors, type RuleError } from "./rule-errors";
import type { CheckedTrade } from "./trade-types";

export interface CostSide {
  readonly lines: readonly ChargeLine[];
  readonly buySideTotal: number;
  readonly sellSideTotal: number;
  readonly roundTripTotal: number;
}

export interface PositionResult {
  readonly shares: number;
  readonly sharesSource: "formula" | "override";
  readonly positionValue: number; // shares x buyPrice
  readonly priceRisk: number; // 1R = shares x (buyPrice - stop)
  readonly grossTargetProfit: number; // shares x (target - buyPrice)
  readonly atTarget: CostSide;
  readonly atStop: CostSide;
  readonly netTargetProfit: number; // gross - atTarget.roundTripTotal
  readonly netStopLoss: number; // priceRisk + atStop.roundTripTotal
  readonly rMultiple: number; // netTargetProfit / priceRisk
  readonly sellRate: number; // fraction of 1, straight line through the two sell-side totals
  readonly sellFlat: number; // sell-side total at the stop minus sellRate x shares x stop
}

export type PositionOutcome =
  | { readonly ok: true; readonly position: PositionResult }
  | { readonly ok: false; readonly errors: RuleError[] };

function sideOf(result: {
  readonly lines: readonly ChargeLine[];
  readonly buySideTotal: number;
  readonly sellSideTotal: number;
  readonly roundTripTotal: number;
}): CostSide {
  return {
    lines: result.lines,
    buySideTotal: result.buySideTotal,
    sellSideTotal: result.sellSideTotal,
    roundTripTotal: result.roundTripTotal,
  };
}

function addUnique(into: RuleError[], more: readonly RuleError[]): void {
  for (const error of more) {
    if (!into.some((e) => e.code === error.code && e.path === error.path)) {
      into.push(error);
    }
  }
}

export function computePosition(
  trade: CheckedTrade,
  shares: number,
  source: "formula" | "override",
): PositionOutcome {
  const atTargetResult = calculateCosts(trade.profile, trade.settings, shares, trade.buyPrice, trade.target);
  const atStopResult = calculateCosts(trade.profile, trade.settings, shares, trade.buyPrice, trade.stop);

  const errors: RuleError[] = [];
  if (!atTargetResult.ok) {
    addUnique(errors, fromCostErrors(atTargetResult.errors, "target"));
  }
  if (!atStopResult.ok) {
    addUnique(errors, fromCostErrors(atStopResult.errors, "stop"));
  }
  if (!atTargetResult.ok || !atStopResult.ok) {
    return { ok: false, errors };
  }

  const atTarget = sideOf(atTargetResult);
  const atStop = sideOf(atStopResult);

  const positionValue = shares * trade.buyPrice;
  const priceRisk = shares * (trade.buyPrice - trade.stop);
  const grossTargetProfit = shares * (trade.target - trade.buyPrice);
  const netTargetProfit = grossTargetProfit - atTarget.roundTripTotal;
  const netStopLoss = priceRisk + atStop.roundTripTotal;
  const rMultiple = netTargetProfit / priceRisk;

  // target > buyPrice > stop, so the divisor is above zero.
  const sellRate =
    (atTarget.sellSideTotal - atStop.sellSideTotal) / (shares * (trade.target - trade.stop));
  const sellFlat = atStop.sellSideTotal - sellRate * shares * trade.stop;

  // positionValue, priceRisk and grossTargetProfit are not checked. Each is at
  // most shares x buyPrice or shares x target, and calculateCosts has already
  // checked that both of those products are finite.
  const targetValues = [netTargetProfit, sellRate, sellFlat];
  const stopValues = [netStopLoss, rMultiple];
  if (!targetValues.every(isFiniteNumber)) {
    errors.push({ code: "value-not-finite", path: "$.target" });
  }
  if (!stopValues.every(isFiniteNumber)) {
    errors.push({ code: "value-not-finite", path: "$.stop" });
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    position: {
      shares,
      sharesSource: source,
      positionValue,
      priceRisk,
      grossTargetProfit,
      atTarget,
      atStop,
      netTargetProfit,
      netStopLoss,
      rMultiple,
      sellRate,
      sellFlat,
    },
  };
}
