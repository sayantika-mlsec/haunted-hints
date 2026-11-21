import { PROFILES, type Profile } from "../../../apps/trade-checker/fees/types";
import { DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../../../apps/trade-checker/src/defaults";
import { DEFAULT_SETTINGS } from "../../../apps/trade-checker/src/settings";
import type { RawTradeInput } from "../../../apps/trade-checker/src/trade-types";
import { BAD_NUMBERS } from "./grids";

// Grid values are whole numbers that avoid every rate value of the Rate_File.

/** Every field is required, so a test cannot leave one out by accident. */
export function makeRaw(args: {
  profile: unknown;
  account: unknown;
  buyPrice: unknown;
  stop: unknown;
  target: unknown;
  settings: unknown;
  riskPercent: unknown;
  thresholds: unknown;
  sharesOverride: unknown;
  winRate: unknown;
}): RawTradeInput {
  return {
    profile: args.profile,
    account: args.account,
    buyPrice: args.buyPrice,
    stop: args.stop,
    target: args.target,
    settings: args.settings,
    riskPercent: args.riskPercent,
    thresholds: args.thresholds,
    sharesOverride: args.sharesOverride,
    winRate: args.winRate,
  };
}

export interface GridPosition {
  readonly profile: Profile;
  readonly account: number;
  readonly buyPrice: number;
  readonly stop: number;
  readonly target: number;
}

// Each row is [account, buyPrice, stop, target].
const POSITION_ROWS: ReadonlyArray<readonly [number, number, number, number]> = [
  [100000, 50, 45, 60],
  [250000, 125, 120, 150],
  [1000000, 400, 380, 460],
  [50000, 32, 30, 36],
  [20000, 8, 7, 10],
];

/** The valid positions for each Profile. */
export const VALID_POSITIONS: Readonly<Record<Profile, readonly GridPosition[]>> = {
  "us-stock-etf": POSITION_ROWS.map(([account, buyPrice, stop, target]) => ({ profile: "us-stock-etf", account, buyPrice, stop, target })),
  "india-stock-delivery": POSITION_ROWS.map(([account, buyPrice, stop, target]) => ({ profile: "india-stock-delivery", account, buyPrice, stop, target })),
  "india-etf-delivery": POSITION_ROWS.map(([account, buyPrice, stop, target]) => ({ profile: "india-etf-delivery", account, buyPrice, stop, target })),
};

/** Every valid position of every Profile, in the order of PROFILES. */
export const ALL_VALID_POSITIONS: readonly GridPosition[] = PROFILES.flatMap((p) => VALID_POSITIONS[p]);

/** A valid raw input for one grid position, with default settings and no shares override or win rate. */
export function rawFromPosition(position: GridPosition): RawTradeInput {
  return makeRaw({
    profile: position.profile,
    account: position.account,
    buyPrice: position.buyPrice,
    stop: position.stop,
    target: position.target,
    settings: { ...DEFAULT_SETTINGS },
    riskPercent: DEFAULT_RISK_PERCENT,
    thresholds: { ...DEFAULT_THRESHOLDS },
    sharesOverride: null,
    winRate: null,
  });
}

/** The bad values for each field. null for the shares override and the win rate means empty, so it is not listed. */
export const BAD_VALUES = {
  profile: [0, 1, null, undefined, "bogus", "india", {}],
  account: BAD_NUMBERS,
  buyPrice: BAD_NUMBERS,
  stop: BAD_NUMBERS,
  target: BAD_NUMBERS,
  settings: [null, undefined, 7, "x", []],
  setting: BAD_NUMBERS,
  riskPercent: [0 / 0, Infinity, -Infinity, 0, -1, 101, "1", null, undefined],
  threshold: [0 / 0, Infinity, -Infinity, 0, -1, "2", null, undefined],
  percentThresholdAbove100: [101, 1000],
  sharesOverride: [0, -1, 3 / 2, 0 / 0, Infinity, "3", undefined],
  winRate: [-1, 101, 0 / 0, Infinity, -Infinity, "5", undefined],
} as const satisfies Record<string, readonly unknown[]>;
