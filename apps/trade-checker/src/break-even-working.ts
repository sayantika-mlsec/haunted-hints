// The figures behind the break-even price, for the working shown under it. Numbers only.
// Every charge comes from calculateCosts. This file holds no cost formula and reads no rate.
import { calculateCosts } from "./costs";
import type { BreakEvenArgs } from "./break-even";

export interface BreakEvenWorking {
  /** shares x break-even price */
  readonly saleMoney: number;
  /** the sell-side total of calculateCosts at the break-even price */
  readonly saleCharges: number;
  /** saleMoney - saleCharges */
  readonly moneyLeft: number;
  /** shares x buy price + the buy-side total */
  readonly costToCover: number;
}

/**
 * The sale money, the sale charges, the money left and the cost to cover at one price.
 * buySideTotal is the buy-side total of the position (position.atTarget.buySideTotal).
 * Null when calculateCosts rejects the inputs.
 */
export function breakEvenWorking(args: BreakEvenArgs, buySideTotal: number, price: number): BreakEvenWorking | null {
  const costs = calculateCosts(args.profile, args.settings, args.shares, args.buyPrice, price);
  if (!costs.ok) {
    return null;
  }
  const saleMoney = args.shares * price;
  return {
    saleMoney,
    saleCharges: costs.sellSideTotal,
    moneyLeft: saleMoney - costs.sellSideTotal,
    costToCover: args.shares * args.buyPrice + buySideTotal,
  };
}
