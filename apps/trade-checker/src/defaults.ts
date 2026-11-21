import type { Profile } from "../fees/types";
import type { Thresholds } from "./trade-types";

// The Defaults_Module. Only the Trade_UI form state and tests read STARTING_EXAMPLE.
export const DEFAULT_RISK_PERCENT = 1;

export const DEFAULT_THRESHOLDS: Thresholds = {
  "risk-of-account": 2,
  "cost-of-target-profit": 20,
  "reward-multiple": 2,
  "size-of-account": 50,
  "cost-of-risk": 25,
};

export const STARTING_EXAMPLE: {
  readonly profile: Profile;
  readonly account: number;
  readonly buyPrice: number;
  readonly stop: number;
  readonly target: number;
} = {
  profile: "india-stock-delivery",
  account: 2000,
  buyPrice: 100,
  stop: 96,
  target: 104,
};

export const STARTING_SHARES_OVERRIDE = 12;
