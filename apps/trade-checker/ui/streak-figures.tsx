import type { ReactNode } from "react";
import { LEARN_HIDDEN_KEY } from "../src/learn/keys";
import { fillTemplate } from "../src/learn/templates";
import type { StreakSummary } from "../src/simulator/figures";
import { HIGH_PERCENT, MEDIAN_PERCENT, valueAtPercent } from "../src/simulator/percentile";
import type { Formatter } from "./display";
import { isHiddenAnswer, valueClass } from "./hidden-answer";
import { MONEY_DECIMALS } from "./money-decimals";

export interface StreakFiguresProps {
  readonly summary: StreakSummary;
  /** Deepest drop of every run, in percent (the drop list of the account simulation). */
  readonly drops: readonly number[];
  /** Net profit of one trade at the target, after costs: the win size. */
  readonly netTargetProfit: number;
  /** Net loss of one trade at the stop, after costs. */
  readonly netStopLoss: number;
  readonly account: number;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

/**
 * The "1 in 20" line. `high` is the nearest-rank 95th percentile: the smallest value that at least 95% of runs
 * do not exceed. So the runs at or above it are at least 5% of all runs, which is at least 1 in 20.
 */
export function OneInTwentyLine({ summary, fmt, t }: Pick<StreakFiguresProps, "summary" | "fmt" | "t">): ReactNode {
  return <p className="trade-sim-one-in-20">{fillTemplate(t("trade.sim.one-in-20"), { streak: fmt(summary.high, 0) })}</p>;
}

/**
 * The four tiles of the Simulate card: two streak tiles and two deepest-drop tiles. Each figure goes through fmt.
 * A hidden figure is shown alone, with no symbol. Both drop tiles are hidden while the win size or the loss size is hidden.
 */
export function StreakTiles({ summary, drops, netTargetProfit, netStopLoss, fmt, t }: StreakFiguresProps): ReactNode {
  const medianText = fmt(summary.median, 0);
  const highText = fmt(summary.high, 0);
  const sizesHidden =
    isHiddenAnswer(fmt(netTargetProfit, MONEY_DECIMALS), t) || isHiddenAnswer(fmt(netStopLoss, MONEY_DECIMALS), t);
  const dropText = (percent: number): string => {
    if (sizesHidden) return t(LEARN_HIDDEN_KEY);
    const shown = fmt(valueAtPercent(drops, percent), 1);
    return isHiddenAnswer(shown, t) ? shown : fillTemplate(t("trade.sim.tile.percent.value"), { percent: shown });
  };
  return (
    <ul className="trade-sim-tiles">
      <li className="trade-sim-tile trade-sim-tile-median">
        <h3 className="trade-sim-tile-title">{t("trade.sim.tile.median.title")}</h3>
        <p className="trade-sim-tile-value">
          <span className={valueClass("trade-number", medianText, t)}>{medianText}</span>
        </p>
        <p className="trade-sim-tile-note">{t("trade.sim.tile.median.note")}</p>
      </li>
      <li className="trade-sim-tile trade-sim-tile-high">
        <h3 className="trade-sim-tile-title">{t("trade.sim.tile.high.title")}</h3>
        <p className="trade-sim-tile-value">
          <span className={valueClass("trade-number", highText, t)}>{highText}</span>
        </p>
        <p className="trade-sim-tile-note">{t("trade.sim.tile.high.note")}</p>
      </li>
      <li className="trade-sim-tile trade-sim-tile-drop-typical">
        <h3 className="trade-sim-tile-title">{t("trade.sim.tile.drop-typical.title")}</h3>
        <p className="trade-sim-tile-value">
          <span className={valueClass("trade-number", dropText(MEDIAN_PERCENT), t)}>{dropText(MEDIAN_PERCENT)}</span>
        </p>
        <p className="trade-sim-tile-note">{t("trade.sim.tile.drop-typical.note")}</p>
      </li>
      <li className="trade-sim-tile trade-sim-tile-drop-bad">
        <h3 className="trade-sim-tile-title">{t("trade.sim.tile.drop-bad.title")}</h3>
        <p className="trade-sim-tile-value">
          <span className={valueClass("trade-number", dropText(HIGH_PERCENT), t)}>{dropText(HIGH_PERCENT)}</span>
        </p>
        <p className="trade-sim-tile-note">{t("trade.sim.tile.drop-bad.note")}</p>
      </li>
    </ul>
  );
}
