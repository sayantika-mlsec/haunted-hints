import { useMemo } from "react";
import type { Dispatch, ReactNode } from "react";
import { displayNumber } from "skeleton";
import type { ReadyAnalysis } from "../src/learn/run-entries";
import { fillTemplate } from "../src/learn/templates";
import { simRuleKey } from "../src/sim-keys";
import { HIDDEN_NOTE_KEY } from "../src/trade-keys";
import { simulateAccounts } from "../src/simulator/accounts";
import { MAX_TRADES_PER_RUN, RUN_COUNT } from "../src/simulator/constants";
import { hitShare, streakLoss, streakLossPercent, summarise } from "../src/simulator/figures";
import { seedFor } from "../src/simulator/seed";
import { simulateStreaks } from "../src/simulator/simulate";
import { validateSimInput } from "../src/simulator/validate";
import type { SimError } from "../src/simulator/validate";
import { winBasisPoints } from "../src/simulator/win-rate";
import { AccountChart } from "./account-chart";
import type { Formatter } from "./display";
import type { FormAction } from "./form-state";
import { readCount } from "./sim-inputs";
import { isHiddenAnswer, sentenceFor } from "./hidden-answer";
import { SimResultLine } from "./sim-result-line";
import { OneInTwentyLine, StreakTiles } from "./streak-figures";
import { showStreakLossLine } from "./streak-loss-line";
import { StreakHistogram } from "./streak-histogram";

/** The most tombstones drawn in the verdict. A longer streak shows the rest as text. */
export const MAX_STONES = 20;

export interface SimulatorPanelProps {
  readonly analysis: ReadyAnalysis;
  readonly tradesText: string;
  readonly streakText: string;
  readonly seedCounter: number;
  readonly dispatch: Dispatch<FormAction>;
  /** true while a learning problem has started */
  readonly disabled: boolean;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  /** true when the Simulate tab shows a hidden-answer label: the note shows above the tiles. Default false. */
  readonly hiddenNote?: boolean;
  readonly t: (key: string) => string;
}

interface SimulatorResultsProps extends SimulatorPanelProps {
  /** percent, 0 to 100, already checked */
  readonly winRate: number;
}

/** Shows the prompt until the edge is ready, then the simulator. */
export function SimulatorPanel(props: SimulatorPanelProps): ReactNode {
  const { analysis, t } = props;
  const winRate = readyWinRate(analysis);
  if (winRate === null) {
    return <p className="trade-sim-prompt">{t("trade.sim.prompt")}</p>;
  }
  return <SimulatorResults {...props} winRate={winRate} />;
}

/** The checked win rate in percent, or null until the edge is ready. The Stage and the Card share this test. */
export function readyWinRate(analysis: ReadyAnalysis): number | null {
  const edgeReady = analysis.edge.status === "ok" && analysis.winRateError === null;
  return edgeReady ? analysis.trade.winRate : null;
}

/** The translated message for one simulator input error, or null. Used by the Stage, where the inputs are. */
export function errorText(
  errors: readonly SimError[],
  code: SimError["code"],
  t: (key: string) => string,
): string | null {
  if (!errors.some((error) => error.code === code)) return null;
  const text = t(simRuleKey(code));
  return code === "sim:trades-invalid"
    ? fillTemplate(text, { max: displayNumber(MAX_TRADES_PER_RUN, 0) })
    : text;
}

export function SimulatorResults({
  analysis,
  tradesText,
  streakText,
  seedCounter,
  currencySymbol,
  fmt,
  hiddenNote = false,
  t,
  winRate,
}: SimulatorResultsProps): ReactNode {
  const trades = readCount(tradesText);
  const checkLength = readCount(streakText);
  const errors = validateSimInput(trades, checkLength);
  const inputsValid = errors.length === 0;
  const winBp = winBasisPoints(winRate);
  const seed = seedFor(seedCounter);

  const list = useMemo(
    () => (inputsValid ? simulateStreaks(winBp, trades, RUN_COUNT, seed) : null),
    [inputsValid, winBp, trades, seed],
  );
  const summary = useMemo(() => (list === null ? null : summarise(list)), [list]);

  const account = analysis.trade.account;
  const winSize = analysis.position.netTargetProfit;
  const lossSize = analysis.position.netStopLoss;
  const accounts = useMemo(
    () => (inputsValid ? simulateAccounts(winBp, trades, RUN_COUNT, seed, account, winSize, lossSize) : null),
    [inputsValid, winBp, trades, seed, account, winSize, lossSize],
  );

  let results: ReactNode = null;
  if (list !== null && summary !== null && accounts !== null) {
    const share = hitShare(list, checkLength);
    const loss = streakLoss(summary.high, analysis.position.netStopLoss);
    const lossPercent = streakLossPercent(loss, analysis.trade.account);
    const percentText = fmt(lossPercent, 2);
    const streakShown = fmt(summary.median, 0);
    // The stones would give away a hidden streak number, so none is drawn while it is hidden.
    const streakHidden = streakShown !== displayNumber(summary.median, 0);
    const stones = streakHidden ? 0 : summary.median > MAX_STONES ? MAX_STONES : summary.median;
    const more = streakHidden ? 0 : summary.median - stones;
    results = (
      <>
        <div className="trade-sim-verdict-box">
          <p className="trade-sim-verdict">
            <span className="trade-sim-verdict-line">{fillTemplate(t("trade.sim.verdict"), { streak: streakShown })}</span>{" "}
            <span className="trade-sim-verdict-trades">
              {fillTemplate(t("trade.sim.verdict-trades"), { trades: fmt(trades, 0) })}
            </span>
          </p>
          {stones > 0 ? (
            <ul className="trade-sim-stones" aria-hidden="true">
              {Array.from({ length: stones }, (_, index) => (
                <li key={index} className="trade-tombstone">
                  <span className="trade-sim-stone-rip" aria-hidden="true">
                    {t("trade.sim.stone-rip")}
                  </span>
                  {fmt(index + 1, 0)}
                </li>
              ))}
            </ul>
          ) : null}
          {stones > 0 ? <span className="trade-sim-stones-caption">{t("trade.sim.stones-caption")}</span> : null}
          {more > 0 ? (
            <p className="trade-sim-stones-more">{fillTemplate(t("trade.sim.stones-more"), { more: fmt(more, 0) })}</p>
          ) : null}
          <OneInTwentyLine summary={summary} fmt={fmt} t={t} />
        </div>
        {hiddenNote ? <p className="trade-hidden-note">{t(HIDDEN_NOTE_KEY)}</p> : null}
        <StreakTiles
          summary={summary}
          drops={accounts.drops}
          netTargetProfit={analysis.position.netTargetProfit}
          netStopLoss={analysis.position.netStopLoss}
          account={analysis.trade.account}
          currencySymbol={currencySymbol}
          fmt={fmt}
          t={t}
        />
        {showStreakLossLine(lossPercent, isHiddenAnswer(percentText, t)) ? (
          <p className="trade-sim-streak-loss-line">
            {fillTemplate(t("trade.sim.streak-loss-line"), { percent: percentText })}
          </p>
        ) : null}
        <div className="trade-sim-charts">
          <StreakHistogram list={list} fmt={fmt} t={t} />
          <AccountChart
            band={accounts.band}
            account={account}
            tradesPerRun={trades}
            runCount={RUN_COUNT}
            netTargetProfit={winSize}
            netStopLoss={lossSize}
            currencySymbol={currencySymbol}
            fmt={fmt}
            t={t}
          />
        </div>
        <div className="trade-sim-results">
          <p className="trade-sim-result">
            <SimResultLine template={t("trade.sim.result.longest")} figures={{ streak: fmt(summary.max, 0) }} t={t} />
          </p>
          <p className="trade-sim-result">
            <SimResultLine
              template={sentenceFor(t("trade.sim.result.chance"), "share", isHiddenAnswer(fmt(share, 1), t))}
              figures={{ share: fmt(share, 1), length: fmt(checkLength, 0) }}
              t={t}
            />
          </p>
          <p className="trade-sim-note">
            {fillTemplate(t("trade.sim.runs-note"), { runs: fmt(RUN_COUNT, 0) })}
          </p>
        </div>
      </>
    );
  }

  return (
    <div className="trade-sim">
      <p>{t("trade.sim.intro")}</p>
      {results}
      {results === null ? null : <p className="trade-sim-zero-account">{t("trade.sim.zero-account")}</p>}
      <p>{t("trade.sim.assumption-independent")}</p>
      <p>{t("trade.sim.assumption-fixed-size")}</p>
      <p>{t("trade.edge.assumption-typed")}</p>
      <p>{t("trade.sim.assumption-win-rate-step")}</p>
    </div>
  );
}
