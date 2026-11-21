// The edge check: average P&L per trade after costs, for a win rate the
// learner types. The win rate is a percent; winRate in the result is a fraction.
export type EdgeState =
  | { readonly status: "empty" }
  | { readonly status: "ok"; readonly winRate: number; readonly edgeValue: number };

/** w x netTargetProfit - (1 - w) x netStopLoss, with w = percent / 100. */
export function computeEdge(
  winRatePercent: number | null,
  netTargetProfit: number,
  netStopLoss: number,
): EdgeState {
  if (winRatePercent === null) {
    return { status: "empty" };
  }
  const w = winRatePercent / 100;
  return { status: "ok", winRate: w, edgeValue: w * netTargetProfit - (1 - w) * netStopLoss };
}
