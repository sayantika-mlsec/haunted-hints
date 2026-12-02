import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import { fillTemplate } from "../src/learn/templates";
import { WARNING_IDS, type WarningId } from "../src/trade-types";
import type { WarningResult } from "../src/warnings";
import type { Formatter } from "./display";
import { isHiddenAnswer, sentenceFor } from "./hidden-answer";

export interface VerdictCardProps {
  readonly warnings: readonly WarningResult[];
  readonly fmt: Formatter;
  /** true when the stop is too tight: the warnings that divide by 1R are not shown. */
  readonly stopTooTight?: boolean;
  /** true when another tab is showing, so the card takes no room. */
  readonly tabOff?: boolean;
  readonly t: (key: string) => string;
}

/** Warnings whose number is a multiple of 1R or a percent of 1R. */
const R_FIGURE_WARNINGS: ReadonlySet<WarningId> = new Set<WarningId>(["reward-multiple", "cost-of-risk"]);

export interface ShownWarnings {
  /** The fired warnings in WARNING_IDS order. The first one is the main warning. */
  readonly fired: readonly WarningResult[];
  /** How many warnings are shown at all (fewer than five while the stop is too tight). */
  readonly shownCount: number;
}

/** The warnings the verdict counts, split into the fired ones (in WARNING_IDS order) and the count shown. */
export function shownWarnings(warnings: readonly WarningResult[], stopTooTight: boolean): ShownWarnings {
  const shown = warnings.filter((warning) => !(stopTooTight && R_FIGURE_WARNINGS.has(warning.id)));
  const fired = shown
    .filter((warning) => warning.fired)
    .sort((a, b) => WARNING_IDS.indexOf(a.id) - WARNING_IDS.indexOf(b.id));
  return { fired, shownCount: shown.length };
}

/** The headline as two lines. `rest` is null when the sentence has no break. */
export interface HeadlineLines {
  readonly first: string;
  readonly rest: string | null;
}
/**
 * Splits a filled sentence after its first sentence end: a full stop or "।" followed by a space. A full stop inside a
 * number (2.40) has no space after it, so it never splits. The final full stop or "।" is dropped from both lines.
 */
export function splitHeadline(sentence: string): HeadlineLines {
  const trimmed = sentence.trim();
  const match = /^(.*?[.।])\s+(.+)$/su.exec(trimmed);
  const strip = (text: string): string => text.replace(/[.।]+$/u, "").trim();
  if (match === null) return { first: strip(trimmed), rest: null };
  return { first: strip(match[1] ?? ""), rest: strip(match[2] ?? "") };
}
/**
 * The verdict first: the eyebrow with the counts, then the main warning (the first fired warning in WARNING_IDS order)
 * as the headline, with its name and the "main" marker as the body. It is a stone only when a warning fired.
 */
export function VerdictCard({ warnings, fmt, stopTooTight = false, tabOff = false, t }: VerdictCardProps): ReactNode {
  const { fired, shownCount } = shownWarnings(warnings, stopTooTight);
  const main = fired[0];
  const headline =
    main === undefined
      ? { first: "", rest: null }
      : splitHeadline(
          fillTemplate(sentenceFor(t("trade.warning." + main.id), "observed", isHiddenAnswer(fmt(main.observed, 2), t)), {
            observed: fmt(main.observed, 2),
            threshold: displayNumber(main.threshold, 2),
          }),
        );
  const classes = ["trade-verdict-card"];
  if (main !== undefined) classes.push("trade-tombstone");
  if (tabOff) classes.push("trade-tab-off");
  return (
    <div className={classes.join(" ")} role="status">
      {main !== undefined ? <span className="trade-tombstone-mark" aria-hidden="true" /> : null}
      <div className="trade-verdict-text">
        <div className="trade-verdict">
          <p className="trade-verdict-line">{fillTemplate(t("trade.verdict.fired"), { fired: String(fired.length) })}</p>{" "}
          <p className="trade-verdict-line">
            {fillTemplate(t("trade.verdict.passed"), { passed: String(shownCount - fired.length) })}
          </p>
        </div>
        {main !== undefined ? (
          <>
            <p className="trade-verdict-headline">
              <span className="trade-verdict-headline-first">{headline.first}</span>
              {headline.rest !== null ? (
                <>
                  {" "}
                  <span className="trade-verdict-headline-rest">{headline.rest}</span>
                </>
              ) : null}
            </p>
            <p className="trade-verdict-body">
              <strong className="trade-tombstone-main">{t("trade.verdict.main")}</strong>
              {" "}
              <span className="trade-tombstone-name">
                <span className={"trade-shape trade-shape-" + main.id} aria-hidden="true" />
                {t("trade.verdict.name." + main.id)}
              </span>
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}
