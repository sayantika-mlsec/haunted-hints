import type { ReactNode } from "react";
import { Button } from "skeleton/react";
import type { Profile } from "../fees/types";

export type Country = "us" | "india";

/** The profile each control selects. The US button and the two India chips map onto the three engine profiles. */
export const US_PROFILE: Profile = "us-stock-etf";
export const INDIA_STOCK_PROFILE: Profile = "india-stock-delivery";
export const INDIA_ETF_PROFILE: Profile = "india-etf-delivery";

export function countryOf(profile: Profile): Country {
  return profile === US_PROFILE ? "us" : "india";
}

export interface MarketControlProps {
  /** The selected profile. The caller passes the form's market, which starts at the app default. */
  readonly profile: Profile;
  readonly onSelect: (profile: Profile) => void;
  readonly t: (key: string) => string;
  readonly disabled?: boolean;
}

function control(
  label: string,
  selected: boolean,
  target: Profile,
  props: MarketControlProps,
): ReactNode {
  return (
    <Button
      variant={selected ? "primary" : "secondary"}
      className={selected ? "trade-market-button trade-market-active" : "trade-market-button"}
      aria-pressed={selected}
      disabled={props.disabled === true}
      onClick={() => {
        props.onSelect(target);
      }}
    >
      {selected ? <span aria-hidden="true">{"✓ "}</span> : null}
      {label}
    </Button>
  );
}

/** The India ₹ / US $ toggle for the header. Choosing India keeps the current India instrument, or picks Stock from the US market. */
export function MarketToggle(props: MarketControlProps): ReactNode {
  const { profile, t } = props;
  const india = countryOf(profile) === "india";
  return (
    <div className="trade-market-group" role="group" aria-label={t("trade.market-toggle.label")}>
      {control(t("trade.market-toggle.india"), india, india ? profile : INDIA_STOCK_PROFILE, props)}
      {control(t("trade.market-toggle.us"), !india, US_PROFILE, props)}
    </div>
  );
}

/** The Stage chip row: the Stock and ETF buttons, then "Delivery (CNC)" and "Zerodha" as plain pills. Rendered only under India. */
export function InstrumentRow(props: MarketControlProps): ReactNode {
  if (countryOf(props.profile) !== "india") return null;
  return (
    <div className="trade-chip-row">
      <InstrumentChips {...props} />
      <span className="trade-pill">{props.t("trade.market-toggle.delivery")}</span>
      <span className="trade-pill">{props.t("trade.market-toggle.broker")}</span>
    </div>
  );
}

/** The Stock and ETF chips for the input panel. Rendered only under India. "Delivery (CNC)" and "Zerodha" are not chips. */
export function InstrumentChips(props: MarketControlProps): ReactNode {
  const { profile, t } = props;
  if (countryOf(profile) !== "india") return null;
  return (
    <div className="trade-market-group" role="group" aria-label={t("trade.market-toggle.instrument-label")}>
      {control(t("trade.market-toggle.stock"), profile === INDIA_STOCK_PROFILE, INDIA_STOCK_PROFILE, props)}
      {control(t("trade.market-toggle.etf"), profile === INDIA_ETF_PROFILE, INDIA_ETF_PROFILE, props)}
    </div>
  );
}
