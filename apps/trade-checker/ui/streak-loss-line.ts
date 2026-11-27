/**
 * Whether the Simulate card shows the streak-loss line under the tiles.
 * `percent` is the unrounded streakLossPercent. Rounding is for display only, so 100.004 shows the line
 * even though it is written as 100.00. Exactly 100 shows no line. A hidden figure shows no line.
 */
export function showStreakLossLine(percent: number, hidden: boolean): boolean {
  return !hidden && percent > 100;
}
