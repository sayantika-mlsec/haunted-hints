export type Profile = "us-stock-etf" | "india-stock-delivery" | "india-etf-delivery";

export type Side = "buy" | "sell";

export type Status = "confirmed" | "partly-confirmed" | "assumed";

export type Unit =
  | "percent-of-value"
  | "percent-of-charges"
  | "inr-per-order"
  | "inr-per-sale"
  | "usd-per-order"
  | "usd-per-million-value"
  | "usd-per-share"
  | "usd-per-trade";

export interface RateEntry {
  readonly id: string;
  readonly value: number;
  readonly unit: Unit;
  readonly market: Profile;
  readonly side: Side;
  readonly status: Status;
  readonly source: string;
  readonly sourceUrl: readonly string[] | null;
  readonly verifiedOn: string;
}

export const PROFILES = ["us-stock-etf", "india-stock-delivery", "india-etf-delivery"] as const;

export const SIDES = ["buy", "sell"] as const;
