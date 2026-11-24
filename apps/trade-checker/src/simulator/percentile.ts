// Nearest-rank percentile rule, by integer arithmetic only.
export const MEDIAN_PERCENT = 50;
export const HIGH_PERCENT = 95;

/** Rank (1-based) of the percent in a list of runCount values: ceil(percent x runCount / 100). */
export function rankFor(percent: number, runCount: number): number {
  const top = percent * runCount + 99;
  return (top - (top % 100)) / 100;
}

/** The value at the percent of a copy sorted from low to high. The input is not changed. */
export function valueAtPercent(list: readonly number[], percent: number): number {
  if (list.length === 0) {
    throw new RangeError("sim:empty-list");
  }
  const sorted = [...list].sort((a, b) => a - b);
  return sorted[rankFor(percent, sorted.length) - 1];
}
