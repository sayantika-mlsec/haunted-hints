import type { ReactNode } from "react";

export interface SimFooterProps {
  /** true on the Simulate tab. Elsewhere the footer stays mounted but hidden. */
  readonly shown: boolean;
  readonly t: (key: string) => string;
}

/** The Simulate tab footer: the independence statement on the left, the not-advice line on the right. It does not depend on the win rate. */
export function SimFooter({ shown, t }: SimFooterProps): ReactNode {
  return (
    <footer className={shown ? "trade-sim-footer" : "trade-sim-footer trade-tab-off"}>
      <p>{t("trade.sim.footer.assumption")}</p>
      <p>{t("trade.footer.not-advice")}</p>
    </footer>
  );
}
