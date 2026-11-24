// Exact chance of at least one losing streak of length k or more in n independent trades.
// w is the win chance, from 0 to 1. No randomness, and no use of the Simulator_Logic.
//
// Dynamic program over the current losing-run length. States 0 to k - 1 hold the chance
// of being in that run length with no streak of k yet. The absorbing state k holds the
// chance that a streak of k has already happened.
export function exactStreakChance(n: number, k: number, w: number): number {
  const loss = 1 - w;
  let live: number[] = new Array<number>(k).fill(0);
  live[0] = 1;
  let absorbed = 0;
  for (let trade = 0; trade < n; trade += 1) {
    const next: number[] = new Array<number>(k).fill(0);
    for (let run = 0; run < k; run += 1) {
      const here = live[run] ?? 0;
      // A win resets the run to 0.
      next[0] = (next[0] ?? 0) + here * w;
      // A loss extends the run by 1. Reaching k is absorbed.
      if (run + 1 === k) {
        absorbed += here * loss;
      } else {
        next[run + 1] = (next[run + 1] ?? 0) + here * loss;
      }
    }
    live = next;
  }
  return absorbed;
}
