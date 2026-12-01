import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import { fillTemplate } from "../src/learn/templates";
import { WARNING_IDS, type WarningId } from "../src/trade-types";
import type { WarningResult } from "../src/warnings";
import type { Formatter } from "./display";
import { isHiddenAnswer, valueClass } from "./hidden-answer";

export interface ChecksListProps {
  readonly warnings: readonly WarningResult[];
  readonly fmt: Formatter;
  /** true when the stop is too tight (see isStopTooTight): the rows that show an R figure are not shown. */
  readonly stopTooTight?: boolean;
  readonly t: (key: string) => string;
  /** Shown at the bottom of the panel, after the rows (the charge summary and its link). */
  readonly action?: ReactNode;
}

/** Checks whose value is a multiple of 1R or a percent of 1R. */
const R_FIGURE_CHECKS: ReadonlySet<WarningId> = new Set<WarningId>(["reward-multiple", "cost-of-risk"]);

/** The reward row is in R; every other row is a percent. A hidden value gets no unit, only the limit does. */
function valueKey(id: WarningId, hidden: boolean): string {
  const base = id === "reward-multiple" ? "trade.checks.value-r" : "trade.checks.value-percent";
  return hidden ? base + "-hidden" : base;
}

/**
 * One row for each existing warning: "value / limit" and a pass or fail mark in text.
 * The values and the pass or fail result come from the existing warning results, unchanged.
 * The reward row value is the reward multiple after costs, and its limit is the user's own threshold.
 */
export function ChecksList({ warnings, fmt, stopTooTight = false, t, action }: ChecksListProps): ReactNode {
  // Same order as the verdict: WARNING_IDS order.
  const shown = warnings
    .filter((warning) => !(stopTooTight && R_FIGURE_CHECKS.has(warning.id)))
    .sort((a, b) => WARNING_IDS.indexOf(a.id) - WARNING_IDS.indexOf(b.id));
  return (
    <section className="trade-checks-panel">
      <h2 className="trade-checks-title">{t("trade.checks.title")}</h2>
      <ul className="trade-checks-list">
        {shown.map((warning) => (
          <li key={warning.id} className={`trade-check trade-check-${warning.id}`}>
            <span className="trade-check-name">{t(`trade.verdict.name.${warning.id}`)}</span>{" "}
            <span className={valueClass("trade-check-value", fmt(warning.observed, 2), t)}>
              {fillTemplate(t(valueKey(warning.id, isHiddenAnswer(fmt(warning.observed, 2), t))), {
                value: fmt(warning.observed, 2),
                limit: displayNumber(warning.threshold, 2),
              })}
            </span>{" "}
            <span className={`trade-check-mark trade-check-${warning.fired ? "fail" : "pass"}`}>
              <span className="trade-check-glyph" aria-hidden="true" />
              <span className="trade-visually-hidden">{t(warning.fired ? "trade.checks.fail" : "trade.checks.pass")}</span>
            </span>
          </li>
        ))}
      </ul>
      {action}
    </section>
  );
}
