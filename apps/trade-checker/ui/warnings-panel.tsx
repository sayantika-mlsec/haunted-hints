import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import { fillTemplate } from "../src/learn/templates";
import { WARNING_IDS, type WarningId } from "../src/trade-types";
import type { WarningResult } from "../src/warnings";
import type { Formatter } from "./display";

export interface WarningsPanelProps {
  readonly warnings: readonly WarningResult[];
  readonly fmt: Formatter;
  /** true when the stop is too tight: the warnings that divide by 1R are not shown. */
  readonly stopTooTight?: boolean;
  readonly t: (key: string) => string;
}

/** Warnings whose number is a multiple of 1R or a percent of 1R. */
const R_FIGURE_WARNINGS: ReadonlySet<WarningId> = new Set<WarningId>(["reward-multiple", "cost-of-risk"]);
/** One Tombstone per fired Warning. The text holds the name, the observed value and the threshold. */
export function WarningsPanel({ warnings, fmt, stopTooTight = false, t }: WarningsPanelProps): ReactNode {
  const shown = warnings.filter((warning) => !(stopTooTight && R_FIGURE_WARNINGS.has(warning.id)));
  // The main warning is the first fired warning in WARNING_IDS order, and it comes first.
  const fired = shown
    .filter((warning) => warning.fired)
    .sort((a, b) => WARNING_IDS.indexOf(a.id) - WARNING_IDS.indexOf(b.id));
  const passed = shown.length - fired.length;
  return (
    <div className="trade-warnings">
      <p className="trade-verdict">
        {fillTemplate(t("trade.verdict.line"), { fired: String(fired.length), passed: String(passed) })}
      </p>
      {fired.length > 0 ? (
        <ul className="trade-tombstones">
          {fired.map((warning, index) => (
            <li key={warning.id} className="trade-tombstone">
              <span className="trade-tombstone-mark" aria-hidden="true" />
              {fillTemplate(t("trade.warning." + warning.id), {
                observed: fmt(warning.observed, 2),
                threshold: displayNumber(warning.threshold, 2),
              })}
              {" "}
              <span className="trade-tombstone-name">
                <span className={"trade-shape trade-shape-" + warning.id} aria-hidden="true" />
                {t("trade.verdict.name." + warning.id)}
              </span>
              {index === 0 ? (
                <>
                  {" "}
                  <strong className="trade-tombstone-main">{t("trade.verdict.main")}</strong>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="trade-warning-exits">{t("trade.warning.which-exit")}</p>
    </div>
  );
}
