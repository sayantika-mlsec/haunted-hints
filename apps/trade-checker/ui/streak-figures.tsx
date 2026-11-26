import type { ReactNode } from "react";
import { fillTemplate } from "../src/learn/templates";
import { streakLoss, streakLossPercent } from "../src/simulator/figures";
import type { StreakSummary } from "../src/simulator/figures";
import type { Formatter } from "./display";
import { isHiddenAnswer } from "./hidden-answer";
import { Money } from "./tiles";

export interface StreakFiguresProps {
  readonly summary: StreakSummary;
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

/** The four streak tiles of the Simulate card. Each figure goes through fmt; a hidden figure is shown alone, with no symbol. */
export function StreakTiles({ summary, netStopLoss, account, currencySymbol, fmt, t }: StreakFiguresProps): ReactNode {
  const loss = streakLoss(summary.high, netStopLoss);
  const medianText = fmt(summary.median, 0);
  const highText = fmt(summary.high, 0);
  const lossText = fmt(loss, 2);
  const percentText = fmt(streakLossPercent(loss, account), 2);
  return (
    <ul className="trade-sim-tiles">
      <li className="trade-sim-tile trade-sim-tile-median">
        <h3 className="trade-sim-tile-title">{t("trade.sim.tile.median.title")}</h3>
        <p className="trade-sim-tile-value">
          <span className="trade-number">{medianText}</span>
        </p>
        <p className="trade-sim-tile-note">{t("trade.sim.tile.median.note")}</p>
      </li>
      <li className="trade-sim-tile trade-sim-tile-high">
        <h3 className="trade-sim-tile-title">{t("trade.sim.tile.high.title")}</h3>
        <p className="trade-sim-tile-value">
          <span className="trade-number">{highText}</span>
        </p>
        <p className="trade-sim-tile-note">{t("trade.sim.tile.high.note")}</p>
      </li>
      <li className="trade-sim-tile trade-sim-tile-loss">
        <h3 className="trade-sim-tile-title">{t("trade.sim.tile.loss.title")}</h3>
        <p className="trade-sim-tile-value">
          <Money text={lossText} currencySymbol={currencySymbol} t={t} />
        </p>
        <p className="trade-sim-tile-note">{fillTemplate(t("trade.sim.tile.loss.note"), { streak: highText })}</p>
      </li>
      <li className="trade-sim-tile trade-sim-tile-percent">
        <h3 className="trade-sim-tile-title">{t("trade.sim.tile.percent.title")}</h3>
        <p className="trade-sim-tile-value">
          <span className="trade-number">
            {isHiddenAnswer(percentText, t) ? percentText : fillTemplate(t("trade.sim.tile.percent.value"), { percent: percentText })}
          </span>
        </p>
        <p className="trade-sim-tile-note">{t("trade.sim.tile.percent.note")}</p>
      </li>
    </ul>
  );
}
