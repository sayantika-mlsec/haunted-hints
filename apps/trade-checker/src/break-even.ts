// The break-even price and win rate. Every cost comes from calculateCosts.
// This file holds no cost formula and reads no rate.
import type { Profile } from "../fees/types";
import { calculateCosts } from "./costs";
import { isFiniteNumber } from "./finite";
import type { PositionResult } from "./position";
import { centsToDollars, ceilCents, floorCents, multiplyDecimal, toDecimal } from "./rounding";
import { fromCostErrors, type RuleError } from "./rule-errors";
import type { Settings } from "./settings";

export type BreakEvenResult =
  | { readonly status: "found"; readonly price: number; readonly cents: bigint }
  | { readonly status: "not-found" }
  | { readonly status: "error"; readonly errors: readonly RuleError[] };

export type BreakEvenWinRate =
  | { readonly status: "ok"; readonly value: number } // fraction of 1
  | { readonly status: "unreachable" };

export interface BreakEvenArgs {
  readonly profile: Profile;
  readonly settings: Settings;
  readonly shares: number;
  readonly buyPrice: number;
}

export type ProfitOutcome =
  | { readonly ok: true; readonly value: number }
  | { readonly ok: false; readonly errors: readonly RuleError[] };

/** shares x (sellPrice - buyPrice) minus the round-trip cost of calculateCosts. */
export function profitAfterCosts(args: BreakEvenArgs, sellPrice: number): ProfitOutcome {
  const costs = calculateCosts(args.profile, args.settings, args.shares, args.buyPrice, sellPrice);
  if (!costs.ok) {
    return { ok: false, errors: fromCostErrors(costs.errors, "target") };
  }
  return { ok: true, value: args.shares * (sellPrice - args.buyPrice) - costs.roundTripTotal };
}

type Test = { readonly kind: "pass" } | { readonly kind: "fail" } | { readonly kind: "error"; readonly errors: readonly RuleError[] };

function testCents(args: BreakEvenArgs, cents: bigint): Test {
  const outcome = profitAfterCosts(args, centsToDollars(cents));
  if (!outcome.ok) {
    return { kind: "error", errors: outcome.errors };
  }
  return outcome.value >= 0 ? { kind: "pass" } : { kind: "fail" };
}

function found(cents: bigint): BreakEvenResult {
  return { status: "found", price: centsToDollars(cents), cents };
}

/**
 * Least grid price above the buy price with a profit after costs of zero or
 * above. Doubling steps from the first grid price, then bisection. The limit
 * is the least grid price at or above twice the buy price, and it is tested.
 */
export function findBreakEven(args: BreakEvenArgs): BreakEvenResult {
  const first = floorCents(toDecimal(args.buyPrice)) + 1n;
  const limit = ceilCents(multiplyDecimal(toDecimal(args.buyPrice), toDecimal(2)), 0n);

  const atFirst = testCents(args, first);
  if (atFirst.kind === "error") {
    return { status: "error", errors: atFirst.errors };
  }
  if (atFirst.kind === "pass") {
    return found(first);
  }
  if (first >= limit) {
    return { status: "not-found" };
  }

  let lo = first; // the last price known to fail
  let distance = 1n;
  let hi = first;
  for (;;) {
    hi = first + distance;
    if (hi > limit) {
      hi = limit;
    }
    const atHi = testCents(args, hi);
    if (atHi.kind === "error") {
      return { status: "error", errors: atHi.errors };
    }
    if (atHi.kind === "pass") {
      break;
    }
    if (hi === limit) {
      return { status: "not-found" };
    }
    lo = hi;
    distance = distance * 2n;
  }

  while (hi - lo > 1n) {
    const mid = (lo + hi) / 2n;
    const atMid = testCents(args, mid);
    if (atMid.kind === "error") {
      return { status: "error", errors: atMid.errors };
    }
    if (atMid.kind === "pass") {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return found(hi);
}

/** Net stop loss divided by the sum of net target profit and net stop loss. */
export function breakEvenWinRate(netTargetProfit: number, netStopLoss: number): BreakEvenWinRate {
  if (netTargetProfit <= 0) {
    return { status: "unreachable" };
  }
  return { status: "ok", value: netStopLoss / (netTargetProfit + netStopLoss) };
}

/**
 * The learner's hand formula, rounded up to the grid:
 * (shares x buyPrice + buySideTotal + sellFlat) / (shares x (1 - sellRate)).
 * Null when the value is not finite or not above zero.
 */
export function handBreakEven(args: BreakEvenArgs, position: PositionResult): number | null {
  const top = args.shares * args.buyPrice + position.atTarget.buySideTotal + position.sellFlat;
  const bottom = args.shares * (1 - position.sellRate);
  const x = top / bottom;
  if (!isFiniteNumber(x) || !(x > 0)) {
    return null;
  }
  return centsToDollars(ceilCents(toDecimal(x), 0n));
}
