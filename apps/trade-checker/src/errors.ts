export type CostErrorCode =
  | "profile-unknown"
  | "settings-invalid"
  | "setting-invalid"
  | "shares-invalid"
  | "buy-price-invalid"
  | "sell-price-invalid"
  | "value-not-finite";

export interface CostError {
  readonly code: CostErrorCode;
  readonly path: string;
}
