/** The twelve Advice_Phrases (Requirement 7 criterion 13). The list is closed. */
export const ADVICE_PHRASES: readonly string[] = [
  "you should buy",
  "sell now",
  "take this trade",
  "avoid this",
  "skip this",
  "buy now",
  "you should sell",
  "we recommend",
  "guaranteed",
  "risk-free",
  "sure profit",
  "can't lose",
];

/** Labels that are allowed and must never count as advice. */
export const ALLOWED_LABELS: readonly string[] = ["Buy price", "sell side", "take-profit"];

/** Returns each Advice_Phrase found in the text, without regard to letter case. */
export function findAdvicePhrases(text: string): string[] {
  const low = text.toLowerCase();
  return ADVICE_PHRASES.filter((phrase) => low.includes(phrase));
}
