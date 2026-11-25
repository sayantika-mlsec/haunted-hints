import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import { fillTemplate } from "../src/learn/templates";
import type { WarningId } from "../src/trade-types";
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
  const fired = warnings.filter((warning) => warning.fired && !(stopTooTight && R_FIGURE_WARNINGS.has(warning.id)));
  return (
    <div className="trade-warnings">
      {fired.length > 0 ? (
        <ul className="trade-tombstones">
          {fired.map((warning) => (
            <li key={warning.id} className="trade-tombstone">
              {fillTemplate(t("trade.warning." + warning.id), {
                observed: fmt(warning.observed, 2),
                threshold: displayNumber(warning.threshold, 2),
              })}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="trade-warning-exits">{t("trade.warning.which-exit")}</p>
    </div>
  );
}
