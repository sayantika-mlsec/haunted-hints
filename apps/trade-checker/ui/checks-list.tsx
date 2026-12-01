import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import { LEARN_HIDDEN_KEY } from "../src/learn/keys";
import { fillTemplate } from "../src/learn/templates";
import type { PositionResult } from "../src/position";
import { WARNING_IDS, type WarningId } from "../src/trade-types";
import type { WarningResult } from "../src/warnings";
import type { Formatter } from "./display";
import { isHiddenAnswer, valueClass } from "./hidden-answer";

export interface SentenceInput {
  readonly position: PositionResult;
  readonly account: number;
  readonly currencySymbol: string;
}
export interface ChecksListProps {
  readonly warnings: readonly WarningResult[];
  readonly fmt: Formatter;
  /** true when the stop is too tight (see isStopTooTight): the rows that show an R figure are not shown. */
  readonly stopTooTight?: boolean;
  readonly t: (key: string) => string;
  /** The position and account the sentences name. Without it the rows show no sentence. */
  readonly sentences?: SentenceInput;
  /** Shown at the bottom of the panel, after the rows (the charge summary and its link). */
  readonly action?: ReactNode;
}

/** Checks whose value is a multiple of 1R or a percent of 1R. */
const R_FIGURE_CHECKS: ReadonlySet<WarningId> = new Set<WarningId>(["reward-multiple", "cost-of-risk"]);

/** Unit symbols, not text: the reward row is in R, every other row is a percent. */
const PERCENT_SIGN = "%";
const R_SIGN = "R";
function unitSign(id: WarningId): string {
  return id === "reward-multiple" ? R_SIGN : PERCENT_SIGN;
}
/** The reward row must be at least its limit; every other row must be at most its limit (warnings.ts). */
function limitKey(id: WarningId): string {
  return id === "reward-multiple" ? "trade.checks.at-least" : "trade.checks.at-most";
}
/** The money amounts and the reward multiple the sentence of each check names, from the existing position result. */
function sentenceValues(id: WarningId, p: SentenceInput, fmt: Formatter): Readonly<Record<string, string>> {
  const money = (value: number): string => p.currencySymbol + fmt(value, 2);
  const pos = p.position;
  switch (id) {
    case "size-of-account":
      return { position: money(pos.positionValue), account: money(p.account) };
    case "risk-of-account":
      return { loss: money(pos.priceRisk), account: money(p.account) };
    case "reward-multiple":
      return { reward: fmt(pos.rMultiple, 2) };
    case "cost-of-risk":
      return { cost: money(pos.atStop.roundTripTotal), risk: money(pos.priceRisk) };
    case "cost-of-target-profit":
      return { cost: money(pos.atTarget.roundTripTotal), profit: money(pos.grossTargetProfit) };
  }
}
/** The sentence of a check, or null when any number in it is hidden (the "Yours" column already shows the label). */
function sentenceFor(id: WarningId, input: SentenceInput, fmt: Formatter, t: (key: string) => string): string | null {
  const values = sentenceValues(id, input, fmt);
  const hiddenLabel = t(LEARN_HIDDEN_KEY);
  for (const name of Object.keys(values)) {
    if (values[name].includes(hiddenLabel)) return null;
  }
  return fillTemplate(t("trade.checks.sentence." + id), values);
}/**
 * One row for each existing warning: "value / limit" and a pass or fail mark in text.
 * The values and the pass or fail result come from the existing warning results, unchanged.
 * The reward row value is the reward multiple after costs, and its limit is the user's own threshold.
 */
export function ChecksList({ warnings, fmt, stopTooTight = false, t, sentences, action }: ChecksListProps): ReactNode {
  // Same order as the verdict: WARNING_IDS order.
  const shown = warnings
    .filter((warning) => !(stopTooTight && R_FIGURE_CHECKS.has(warning.id)))
    .sort((a, b) => WARNING_IDS.indexOf(a.id) - WARNING_IDS.indexOf(b.id));
  return (
    <section className="trade-checks-panel">
      <h2 className="trade-checks-title">{t("trade.checks.title")}</h2>
      <div className="trade-checks-list">
        <div className="trade-checks-head">
          <span className="trade-checks-head-yours">{t("trade.checks.yours")}</span>
          <span className="trade-checks-head-limit">{t("trade.checks.limit")}</span>
        </div>
        <ul className="trade-checks-rows">
          {shown.map((warning) => {
            const observed = fmt(warning.observed, 2);
            const sentence = sentences === undefined ? null : sentenceFor(warning.id, sentences, fmt, t);
            return (
              <li key={warning.id} className={`trade-check trade-check-${warning.id}`}>
                <span className="trade-check-name">{t(`trade.verdict.name.${warning.id}`)}</span>{" "}
                <span className={valueClass("trade-check-value", observed, t)}>
                  {isHiddenAnswer(observed, t) ? observed : observed + unitSign(warning.id)}
                </span>{" "}
                <span className="trade-check-limit">
                  <span className="trade-check-limit-label">{t(limitKey(warning.id))}</span>{" "}
                  <span className="trade-check-limit-number">{displayNumber(warning.threshold, 2) + unitSign(warning.id)}</span>
                </span>{" "}
                <span className={`trade-check-mark trade-check-${warning.fired ? "fail" : "pass"}`}>
                  <span className="trade-check-glyph" aria-hidden="true" />
                  <span className="trade-visually-hidden">{t(warning.fired ? "trade.checks.fail" : "trade.checks.pass")}</span>
                </span>
                {sentence === null ? null : <p className="trade-check-sentence">{sentence}</p>}
              </li>
            );
          })}
        </ul>
      </div>
      {action}
    </section>
  );
}
