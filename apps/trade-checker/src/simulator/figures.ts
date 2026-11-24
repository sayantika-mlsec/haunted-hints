// Figures derived from the Streak_List. No rounding anywhere.
import { HIGH_PERCENT, MEDIAN_PERCENT, valueAtPercent } from "./percentile";

/** hits x 100 / list.length, with hits the count of values at least checkLength. */
export function hitShare(list: readonly number[], checkLength: number): number {
  let hits = 0;
  for (const value of list) {
    if (value >= checkLength) {
      hits += 1;
    }
  }
  return (hits * 100) / list.length;
}

/** highStreak x netStopLoss. */
export function streakLoss(highStreak: number, netStopLoss: number): number {
  return highStreak * netStopLoss;
}

/** loss / account x 100. */
export function streakLossPercent(loss: number, account: number): number {
  return (loss / account) * 100;
}

export interface StreakSummary {
  readonly median: number;
  readonly high: number;
  readonly max: number;
}

/** Median, high, and largest value of the list. */
export function summarise(list: readonly number[]): StreakSummary {
  let max = list[0];
  for (const value of list) {
    if (value > max) {
      max = value;
    }
  }
  return {
    median: valueAtPercent(list, MEDIAN_PERCENT),
    high: valueAtPercent(list, HIGH_PERCENT),
    max,
  };
}
