// Simulation of Runs: one stream, one step per trade, never restarted between Runs.
import { WIN_SCALE } from "./constants";
import { isWin, nextState, seedToState } from "./generator";

function isWhole(x: number): boolean {
  return x - x === 0 && x % 1 === 0;
}

/**
 * The Longest_Streak (most losses in a row) of every Run.
 * Trades are taken in the order Run 1 trade 1 onward from one stream.
 */
export function simulateStreaks(
  winBasisPoints: number,
  tradesPerRun: number,
  runCount: number,
  seed: number,
): readonly number[] {
  if (
    !isWhole(winBasisPoints) ||
    winBasisPoints < 0 ||
    winBasisPoints > WIN_SCALE ||
    !isWhole(tradesPerRun) ||
    tradesPerRun < 1 ||
    !isWhole(runCount) ||
    runCount < 1 ||
    !isWhole(seed) ||
    seed < 0
  ) {
    throw new RangeError("sim:argument-invalid");
  }
  const result: number[] = [];
  let state = seedToState(seed);
  for (let run = 0; run < runCount; run++) {
    let current = 0;
    let best = 0;
    for (let trade = 0; trade < tradesPerRun; trade++) {
      state = nextState(state);
      if (isWin(state, winBasisPoints)) {
        current = 0;
      } else {
        current += 1;
        if (current > best) best = current;
      }
    }
    result.push(best);
  }
  return result;
}
