import type { ReactNode } from "react";
import type { Profile } from "../fees/types";
import { fillTemplate } from "../src/learn/templates";
import { checkedOn, sourcesFor } from "./trade-footer";

export interface SimFooterProps {
  readonly profile: Profile;
  /** true on the Simulate tab. Elsewhere the footer stays mounted but hidden. */
  readonly shown: boolean;
  readonly t: (key: string) => string;
}

/** The Simulate tab footer: sources and date at the start, the independence statement, the not-advice line at the end. It does not depend on the win rate. */
export function SimFooter({ profile, shown, t }: SimFooterProps): ReactNode {
  const date = checkedOn(profile);
  return (
    <footer className={shown ? "trade-sim-footer" : "trade-sim-footer trade-tab-off"}>
      <div className="trade-sim-footer-line">
        <p>{fillTemplate(t("trade.footer.sources"), { sources: sourcesFor(profile).join(", ") })}</p>
        {date === null ? null : <p>{fillTemplate(t("trade.footer.checked"), { date })}</p>}
        <p>{t("trade.footer.not-advice")}</p>
      </div>
      <p>{t("trade.sim.footer.assumption")}</p>
    </footer>
  );
}
