import type { Profile } from "../fees/types";
import type { Settings } from "./settings";

export const WARNING_IDS = [
  "risk-of-account",
  "cost-of-target-profit",
  "reward-multiple",
  "size-of-account",
  "cost-of-risk",
] as const;

export type WarningId = (typeof WARNING_IDS)[number];
export type Thresholds = Readonly<Record<WarningId, number>>;

/** What the UI hands over. Every field is untrusted. null means "left empty". */
export interface RawTradeInput {
  readonly profile: unknown;
  readonly account: unknown;
  readonly buyPrice: unknown;
  readonly stop: unknown;
  readonly target: unknown;
  readonly settings: unknown;
  readonly riskPercent: unknown;
  readonly thresholds: unknown;
  readonly sharesOverride: unknown; // null = empty
  readonly winRate: unknown; // null = empty; percent, 0 to 100
}

export interface CheckedTrade {
  readonly profile: Profile;
  readonly account: number;
  readonly buyPrice: number;
  readonly stop: number;
  readonly target: number;
  readonly settings: Settings;
  readonly riskPercent: number;
  readonly thresholds: Thresholds;
  readonly sharesOverride: number | null;
  readonly winRate: number | null; // percent, or null when empty
}
