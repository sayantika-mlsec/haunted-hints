import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import { fillTemplate } from "../src/learn/templates";
import type { WarningResult } from "../src/warnings";
import type { Formatter } from "./display";
import { isHiddenAnswer, sentenceFor } from "./hidden-answer";
import { shownWarnings } from "./verdict-card";

export interface WarningsPanelProps {
  readonly warnings: readonly WarningResult[];
  readonly fmt: Formatter;
  /** true when the stop is too tight: the warnings that divide by 1R are not shown. */
  readonly stopTooTight?: boolean;
  /** true when another tab is showing, so the statement alone (no stones) takes no room. */
  readonly tabOff?: boolean;
  readonly t: (key: string) => string;
}

/** The fired warnings after the main one, in WARNING_IDS order. The main warning is in the Verdict_Card. */
export function otherFiredWarnings(warnings: readonly WarningResult[], stopTooTight: boolean): readonly WarningResult[] {
  return shownWarnings(warnings, stopTooTight).fired.slice(1);
}

/**
 * One Haunted_Stone for each fired Warning after the main one, in WARNING_IDS order. The main warning and the verdict
 * line are in the Verdict_Card. Each stone holds, in order: the art mark, the RIP shapes, the explanation (the
 * observed value and the threshold) and the name with its shape mark.
 */
export function WarningsPanel({ warnings, fmt, stopTooTight = false, tabOff = false, t }: WarningsPanelProps): ReactNode {
  const others = otherFiredWarnings(warnings, stopTooTight);
  return (
    <div className={tabOff ? "trade-warnings trade-tab-off" : "trade-warnings"}>
      {others.length > 0 ? (
        <ul className="trade-tombstones">
          {others.map((warning) => (
            <li key={warning.id} className="trade-tombstone">
              <span className="trade-tombstone-mark" aria-hidden="true" />
              <span className="trade-stone-rip" aria-hidden="true" />
              {fillTemplate(sentenceFor(t("trade.warning." + warning.id), "observed", isHiddenAnswer(fmt(warning.observed, 2), t)), {
                observed: fmt(warning.observed, 2),
                threshold: displayNumber(warning.threshold, 2),
              })}
              {" "}
              <span className="trade-tombstone-name">
                <span className={"trade-shape trade-shape-" + warning.id} aria-hidden="true" />
                {t("trade.verdict.name." + warning.id)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="trade-warning-exits">{t("trade.warning.which-exit")}</p>
    </div>
  );
}
