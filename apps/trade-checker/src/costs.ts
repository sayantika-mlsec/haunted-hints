import type { Side } from "../fees/types";
import type { CostError } from "./errors";
import { indiaLines } from "./india";
import { usLines } from "./us";
import { checkInputs } from "./validate-input";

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

// Scope: the result covers the listed charge lines only. It leaves out the
// spread, slippage, exchange access fees, currency conversion and tax
// collected at source. India lines are not rounded one by one, so a contract
// note can differ by a paisa.
//
// Each side total adds that side's line amounts from 0 in line order. The
// round trip total is the buy side total plus the sell side total.
export function calculateCosts(
  profile: unknown,
  settings: unknown,
  shares: unknown,
  buyPrice: unknown,
  sellPrice: unknown,
): CostResult {
  const checked = checkInputs(profile, settings, shares, buyPrice, sellPrice);
  if (!checked.ok) {
    return { ok: false, errors: checked.errors };
  }
  const input = checked.input;
  const buyValue = input.shares * input.buyPrice;
  const sellValue = input.shares * input.sellPrice;

  let buyLines: ChargeLine[];
  let sellLines: ChargeLine[];
  if (input.profile === "us-stock-etf") {
    buyLines = usLines("buy", input.shares, input.buyPrice, buyValue, input.settings);
    sellLines = usLines("sell", input.shares, input.sellPrice, sellValue, input.settings);
  } else {
    buyLines = indiaLines(input.profile, "buy", buyValue, input.settings);
    sellLines = indiaLines(input.profile, "sell", sellValue, input.settings);
  }

  let buySideTotal = 0;
  for (const line of buyLines) {
    buySideTotal += line.amount;
  }
  let sellSideTotal = 0;
  for (const line of sellLines) {
    sellSideTotal += line.amount;
  }

  return {
    ok: true,
    lines: [...buyLines, ...sellLines],
    buySideTotal,
    sellSideTotal,
    roundTripTotal: buySideTotal + sellSideTotal,
  };
}
