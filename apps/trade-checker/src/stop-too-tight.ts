// Bug A: decides whether the stop is too tight. True when the round-trip cost is
// at least 1R, or when 1R is zero or below (so no R figure can be shown).
// It returns a flag only. The UI chooses the words and what to hide.
export function isStopTooTight(roundTripCost: number, priceRisk: number): boolean {
  if (!(priceRisk > 0)) return true;
  return roundTripCost >= priceRisk;
}
