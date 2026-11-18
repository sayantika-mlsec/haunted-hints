// Keeps the ghost level between 1 and 3.
export function boundGhostLevel(hintLevel: number): number {
  return Math.min(Math.max(Math.trunc(hintLevel), 1), 3);
}

// A small ghost that gets clearer as the hint level rises. It holds no text.
export function HintGhost({ hintLevel }: { hintLevel: number }) {
  return <span className={`hh-ghost hh-ghost--${boundGhostLevel(hintLevel)}`} aria-hidden="true" />;
}
