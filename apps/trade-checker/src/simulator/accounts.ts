// Account balances of simulated Runs: balances of one Run, its deepest drop, and the band over many Runs.
import { WIN_SCALE } from "./constants";
import { isWin, nextState, seedToState } from "./generator";
import { HIGH_PERCENT, MEDIAN_PERCENT, rankFor } from "./percentile";

/** Nearest-rank percent of the low edge of the band. */
export const LOW_PERCENT = 5;

/** Most sample trades taken along one Run, not counting trade 0. */
const SAMPLE_LIMIT = 100;

const ARGUMENT_INVALID = "sim:argument-invalid";

export interface AccountBandPoint {
  readonly trade: number;
  /** Low percentile of the balances of all Runs at this trade. */
  readonly low: number;
  /** Median of the balances of all Runs at this trade. */
  readonly middle: number;
  /** High percentile of the balances of all Runs at this trade. */
  readonly high: number;
}

export interface AccountSimulationResult {
  /** Deepest drop of every Run, in percent, in Run order. */
  readonly drops: readonly number[];
  /** One point for each sample trade, from trade 0 to the last trade. */
  readonly band: readonly AccountBandPoint[];
}

function isWhole(x: number): boolean {
  return x - x === 0 && x % 1 === 0;
}

function isFiniteNumber(x: number): boolean {
  return x - x === 0;
}

function checkMoney(account: number, winSize: number, lossSize: number): void {
  if (!(isFiniteNumber(account) && account > 0)) throw new RangeError(ARGUMENT_INVALID);
  if (!(isFiniteNumber(lossSize) && lossSize > 0)) throw new RangeError(ARGUMENT_INVALID);
  if (!isFiniteNumber(winSize)) throw new RangeError(ARGUMENT_INVALID);
}

/**
 * Balance after each trade of one Run, trade 0 included (outcomes.length + 1 values).
 * Balance i is account + wins x winSize - losses x lossSize over the first i outcomes.
 * Once a balance is zero or less, it and every later balance are 0.
 */
export function balancesFor(
  account: number,
  winSize: number,
  lossSize: number,
  outcomes: readonly boolean[],
): readonly number[] {
  checkMoney(account, winSize, lossSize);
  const result: number[] = [account];
  let wins = 0;
  let losses = 0;
  let ruined = false;
  for (const won of outcomes) {
    if (ruined) {
      result.push(0);
      continue;
    }
    if (won) wins += 1;
    else losses += 1;
    const balance = account + wins * winSize - losses * lossSize;
    if (balance <= 0) {
      ruined = true;
      result.push(0);
    } else {
      result.push(balance);
    }
  }
  return result;
}

/** Largest (peak - balance) / peak x 100, the peak being the highest balance so far. 0 when no balance falls. */
export function deepestDropPercent(balances: readonly number[]): number {
  if (balances.length === 0 || !(balances[0] > 0)) throw new RangeError(ARGUMENT_INVALID);
  let peak = balances[0];
  let deepest = 0;
  for (const balance of balances) {
    if (balance > peak) {
      peak = balance;
    } else {
      const drop = ((peak - balance) / peak) * 100;
      if (drop > deepest) deepest = drop;
    }
  }
  return deepest;
}

/** The sample trades 0 to tradesPerRun: j x tradesPerRun / k cut down to a whole number, for j = 0 to k. */
function sampleTrades(tradesPerRun: number): readonly number[] {
  const k = tradesPerRun < SAMPLE_LIMIT ? tradesPerRun : SAMPLE_LIMIT;
  const trades: number[] = [];
  for (let j = 0; j <= k; j++) {
    const m = j * tradesPerRun;
    trades.push((m - (m % k)) / k);
  }
  return trades;
}

/**
 * Deepest drop of every Run and the band of balances over all Runs.
 * One stream is read Run by Run, trade by trade, in the order simulateStreaks uses.
 */
export function simulateAccounts(
  winBasisPoints: number,
  tradesPerRun: number,
  runCount: number,
  seed: number,
  account: number,
  winSize: number,
  lossSize: number,
): AccountSimulationResult {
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
    throw new RangeError(ARGUMENT_INVALID);
  }
  checkMoney(account, winSize, lossSize);

  const trades = sampleTrades(tradesPerRun);
  const columns: number[][] = trades.map(() => []);
  const drops: number[] = [];
  let state = seedToState(seed);
  for (let run = 0; run < runCount; run++) {
    const outcomes: boolean[] = [];
    for (let trade = 0; trade < tradesPerRun; trade++) {
      state = nextState(state);
      outcomes.push(isWin(state, winBasisPoints));
    }
    const balances = balancesFor(account, winSize, lossSize, outcomes);
    drops.push(deepestDropPercent(balances));
    for (let s = 0; s < trades.length; s++) columns[s].push(balances[trades[s]]);
  }

  // Each column is sorted once; the three values are read from that one sorted list.
  const band: AccountBandPoint[] = trades.map((trade, s) => {
    const sorted = Float64Array.from(columns[s]).sort();
    return {
      trade,
      low: sorted[rankFor(LOW_PERCENT, sorted.length) - 1],
      middle: sorted[rankFor(MEDIAN_PERCENT, sorted.length) - 1],
      high: sorted[rankFor(HIGH_PERCENT, sorted.length) - 1],
    };
  });
  return { drops, band };
}
