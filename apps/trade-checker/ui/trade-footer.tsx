import type { ReactNode } from "react";
import { RATE_ENTRIES } from "../fees/rates";
import type { Profile } from "../fees/types";
import { fillTemplate } from "../src/learn/templates";

export interface TradeFooterProps {
  readonly profile: Profile;
  readonly t: (key: string) => string;
}

const INDIA_PROFILES: readonly Profile[] = ["india-stock-delivery", "india-etf-delivery"];

/** The charge sources of a profile, in file order, each name once. Read from the rate data. */
export function sourcesFor(profile: Profile): readonly string[] {
  const names: string[] = [];
  for (const entry of RATE_ENTRIES) {
    if (entry.market === profile && !names.includes(entry.source)) names.push(entry.source);
  }
  return names;
}

/** The latest date checked among the rates of a profile, or null when it has none. Dates are YYYY-MM-DD, so text order is date order. */
export function checkedOn(profile: Profile): string | null {
  let latest: string | null = null;
  for (const entry of RATE_ENTRIES) {
    if (entry.market === profile && (latest === null || entry.verifiedOn > latest)) latest = entry.verifiedOn;
  }
  return latest;
}

/** The footer line: charge sources, the date the rates were checked, the product, and the not-advice line. */
export function TradeFooter({ profile, t }: TradeFooterProps): ReactNode {
  const date = checkedOn(profile);
  return (
    <footer className="trade-footer">
      <p>{fillTemplate(t("trade.footer.sources"), { sources: sourcesFor(profile).join(", ") })}</p>
      {date === null ? null : <p>{fillTemplate(t("trade.footer.checked"), { date })}</p>}
      {INDIA_PROFILES.includes(profile) ? <p>{t("trade.footer.india-product")}</p> : null}
      <p>{t("trade.footer.not-advice")}</p>
    </footer>
  );
}
