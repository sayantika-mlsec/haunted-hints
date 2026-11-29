import type { ReactNode } from "react";
import { RATE_ENTRIES } from "../fees/rates";
import type { Profile } from "../fees/types";
import { fillTemplate } from "../src/learn/templates";

export interface TradeFooterProps {
  readonly profile: Profile;
  /** true on the Check tab. Elsewhere the footer stays mounted but hidden. */
  readonly shown: boolean;
  readonly t: (key: string) => string;
  /** The long statements, shown on the lines after the first line. */
  readonly statements?: ReactNode;
}

const INDIA_PROFILES: readonly Profile[] = ["india-stock-delivery", "india-etf-delivery"];

const hasLink = (entry: { readonly sourceUrl: readonly string[] | null }): boolean =>
  entry.sourceUrl !== null && entry.sourceUrl.length > 0;

/** The raw `source` strings of the linked entries of a profile, in file order, each string once. */
function linkedSourceStrings(profile: Profile): readonly string[] {
  const strings: string[] = [];
  for (const entry of RATE_ENTRIES) {
    if (entry.market === profile && hasLink(entry) && !strings.includes(entry.source)) strings.push(entry.source);
  }
  return strings;
}

/** Organisation names in one source string: split on " and ", drop a trailing bracketed note, trim. */
function organisationsIn(source: string): readonly string[] {
  return source
    .split(" and ")
    .map((part) => part.replace(/\s*\([^()]*\)\s*$/, "").trim())
    .filter((part) => part.length > 0);
}

/** The charge sources of a profile as organisation names, in order of first appearance, each name once. Only entries with a link count. Read from the rate data. */
export function sourcesFor(profile: Profile): readonly string[] {
  const names: string[] = [];
  for (const source of linkedSourceStrings(profile)) {
    for (const name of organisationsIn(source)) {
      if (!names.includes(name)) names.push(name);
    }
  }
  return names;
}

/** Names of a profile with no link and no linked sibling (model assumptions), in file order, each name once. */
export function notesFor(profile: Profile): readonly string[] {
  const linked = linkedSourceStrings(profile);
  const names: string[] = [];
  for (const entry of RATE_ENTRIES) {
    if (entry.market === profile && !hasLink(entry) && !linked.includes(entry.source) && !names.includes(entry.source)) {
      names.push(entry.source);
    }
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
export function TradeFooter({ profile, shown, t, statements }: TradeFooterProps): ReactNode {
  const date = checkedOn(profile);
  const notes = notesFor(profile);
  return (
    <footer className={shown ? "trade-footer" : "trade-footer trade-tab-off"}>
      <div className="trade-footer-line">
        {/* Task 11.17: sources, date checked, product and broker are one group at the left. "Not investment advice"
            is the last item, at the right. When the line wraps, it starts at the left edge. */}
        <div className="trade-footer-facts">
          <p>{fillTemplate(t("trade.footer.sources"), { sources: sourcesFor(profile).join(", ") })}</p>
          {notes.length === 0 ? null : <p>{fillTemplate(t("trade.footer.model-note"), { notes: notes.join(", ") })}</p>}
          {date === null ? null : <p>{fillTemplate(t("trade.footer.checked"), { date })}</p>}
          {INDIA_PROFILES.includes(profile) ? <p>{t("trade.footer.india-product")}</p> : null}
        </div>
        <p>{t("trade.footer.not-advice")}</p>
      </div>
      {statements}
    </footer>
  );
}
