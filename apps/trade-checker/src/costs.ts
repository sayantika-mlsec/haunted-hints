import type { Side } from "../fees/types";
import type { CostError } from "./errors";

export type ChargeId =
  | "brokerage"
  | "commission"
  | "stt"
  | "exchange-txn"
  | "sebi-fee"
  | "gst"
  | "stamp-duty"
  | "dp-charge"
  | "sec-fee"
  | "finra-taf";

export type BasisKind = "value" | "shares" | "orders" | "charges";

export interface ChargeLine {
  readonly charge: ChargeId;
  readonly side: Side;
  readonly amount: number; // finite, zero or above
  readonly basis: number; // the number the rate was applied to
  readonly basisKind: BasisKind;
  readonly rateIds: readonly string[]; // empty for a line that comes only from a setting
}

export type CostResult =
  | {
      readonly ok: true;
      readonly lines: readonly ChargeLine[];
      readonly buySideTotal: number;
      readonly sellSideTotal: number;
      readonly roundTripTotal: number;
    }
  | { readonly ok: false; readonly errors: readonly CostError[] };
