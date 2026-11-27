/** Which of the three figures the histogram would reveal are hidden in learning mode. */
export interface HistogramHiddenFlags {
  readonly median: boolean;
  readonly high: boolean;
  readonly longest: boolean;
}

/**
 * Whether the histogram hides its bars, counts and text summary.
 * The bars give away the median, the 95th percentile and the longest streak, so one hidden flag is enough to hide them all.
 */
export function isHistogramHidden(flags: HistogramHiddenFlags): boolean {
  return flags.median || flags.high || flags.longest;
}
