import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import { fillTemplate } from "../src/learn/templates";
import type { WarningResult } from "../src/warnings";
import type { Formatter } from "./display";

export interface WarningsPanelProps {
  readonly warnings: readonly WarningResult[];
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

/** One Tombstone per fired Warning. The text holds the name, the observed value and the threshold. */
export function WarningsPanel({ warnings, fmt, t }: WarningsPanelProps): ReactNode {
  const fired = warnings.filter((warning) => warning.fired);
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
