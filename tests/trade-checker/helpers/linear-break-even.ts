import {
  profitAfterCosts,
  type BreakEvenArgs,
  type BreakEvenResult,
} from "../../../apps/trade-checker/src/break-even";
import { centsToDollars, ceilCents, floorCents, multiplyDecimal, toDecimal } from "../../../apps/trade-checker/src/rounding";

/** First tested grid price in cents: the least grid price above the buy price. */
export function firstCents(buyPrice: number): bigint {
  return floorCents(toDecimal(buyPrice)) + 1n;
}

/** Search limit in cents: the least grid price at or above twice the buy price. */
export function limitCents(buyPrice: number): bigint {
  return ceilCents(multiplyDecimal(toDecimal(buyPrice), toDecimal(2)), 0n);
}

/** Reference: tests every grid price from the first one to the limit, one cent at a time. */
export function linearBreakEven(args: BreakEvenArgs): BreakEvenResult {
  const limit = limitCents(args.buyPrice);
  for (let cents = firstCents(args.buyPrice); cents <= limit; cents += 1n) {
    const outcome = profitAfterCosts(args, centsToDollars(cents));
    if (!outcome.ok) {
      return { status: "error", errors: outcome.errors };
    }
    if (outcome.value >= 0) {
      return { status: "found", price: centsToDollars(cents), cents };
    }
  }
  return { status: "not-found" };
}
