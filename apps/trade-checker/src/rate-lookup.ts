import { RATE_ENTRIES } from "../fees/rates";
import type { Profile, RateEntry, Side } from "../fees/types";

export type RateId = (typeof RATE_ENTRIES)[number]["id"];

export type RateSlug =
  | "brokerage"
  | "stt"
  | "exchange-txn"
  | "sebi-fee"
  | "gst"
  | "stamp-duty"
  | "dp-charge"
  | "sec-fee"
  | "sec-fee-min"
  | "finra-taf"
  | "finra-taf-max"
  | "finra-taf-min"
  | "commission";

export function rateId<M extends Profile, S extends Side, G extends RateSlug>(
  market: M,
  side: S,
  slug: G,
): `${M}.${S}.${G}` {
  return `${market}.${side}.${slug}`;
}

const ENTRY_BY_ID: ReadonlyMap<string, RateEntry> = new Map(
  RATE_ENTRIES.map((entry): [string, RateEntry] => [entry.id, Object.freeze({ ...entry })]),
);

export function rateOf(id: RateId): RateEntry {
  const entry = ENTRY_BY_ID.get(id);
  if (entry === undefined) {
    throw new Error("rate-missing:" + id);
  }
  return entry;
}
