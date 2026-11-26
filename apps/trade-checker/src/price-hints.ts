import { isFiniteNumber } from "./finite";

// Pure numbers for the stop and target hints on the Check tab. No text, no rounding.
// Both return null when the inputs cannot give a meaningful figure.

// Percent of the buy price that the stop sits below it: (buy - stop) / buy * 100.
export function stopBelowBuyPercent(buyPrice: number, stopPrice: number): number | null {
  if (!isFiniteNumber(buyPrice) || !isFiniteNumber(stopPrice)) return null;
  if (!(buyPrice > 0)) return null;
  return ((buyPrice - stopPrice) / buyPrice) * 100;
}

// Reward in R above the buy price: (target - buy) / (buy - stop).
export function rewardInR(buyPrice: number, stopPrice: number, targetPrice: number): number | null {
  if (!isFiniteNumber(buyPrice) || !isFiniteNumber(stopPrice) || !isFiniteNumber(targetPrice)) {
    return null;
  }
  if (!(buyPrice > 0)) return null;
  const risk = buyPrice - stopPrice;
  if (!(risk > 0)) return null;
  return (targetPrice - buyPrice) / risk;
}
