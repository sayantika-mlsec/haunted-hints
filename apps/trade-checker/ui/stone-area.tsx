import type { ReactNode } from "react";
import type { WarningResult } from "../src/warnings";
import type { Formatter } from "./display";
import { otherFiredWarnings, WarningsPanel } from "./warnings-panel";

export interface StoneAreaProps {
  readonly warnings: readonly WarningResult[];
  readonly fmt: Formatter;
  /** true when the stop is too tight: the warnings that divide by 1R are not shown. */
  readonly stopTooTight?: boolean;
  /** true when another tab is showing, so the area takes no room. */
  readonly tabOff?: boolean;
  readonly t: (key: string) => string;
}

/**
 * The Stone_Area (Requirement 141): the section with the warnings heading and one stone for each fired warning after
 * the main one. With one fired warning or none there is no section, no heading and no stone. The "which exit"
 * statement the panel always had stays on screen in that case, as a plain line.
 */
export function StoneArea({ warnings, fmt, stopTooTight = false, tabOff = false, t }: StoneAreaProps): ReactNode {
  if (otherFiredWarnings(warnings, stopTooTight).length === 0) {
    return <WarningsPanel warnings={warnings} fmt={fmt} stopTooTight={stopTooTight} tabOff={tabOff} t={t} />;
  }
  return (
    <section className={tabOff ? "trade-stone-area trade-tab-off" : "trade-stone-area"} aria-labelledby="trade-warnings-title">
      <h2 id="trade-warnings-title">{t("trade.app.section.warnings")}</h2>
      <WarningsPanel warnings={warnings} fmt={fmt} stopTooTight={stopTooTight} t={t} />
    </section>
  );
}
