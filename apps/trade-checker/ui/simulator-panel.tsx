import { useMemo } from "react";
import type { Dispatch, ReactNode } from "react";
import { Button } from "skeleton/react";
import { displayNumber } from "skeleton";
import type { ReadyAnalysis } from "../src/learn/run-entries";
import { fillTemplate } from "../src/learn/templates";
import { simRuleKey } from "../src/sim-keys";
import { MAX_TRADES_PER_RUN, RUN_COUNT } from "../src/simulator/constants";
import { hitShare, streakLoss, streakLossPercent, summarise } from "../src/simulator/figures";
import { seedFor } from "../src/simulator/seed";
import { simulateStreaks } from "../src/simulator/simulate";
import { validateSimInput } from "../src/simulator/validate";
import type { SimError } from "../src/simulator/validate";
import { winBasisPoints } from "../src/simulator/win-rate";
import type { Formatter } from "./display";
import { NumberField } from "./fields";
import type { FormAction } from "./form-state";
import { readCount } from "./sim-inputs";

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
  readonly t: (key: string) => string;
}

interface SimulatorResultsProps extends SimulatorPanelProps {
  /** percent, 0 to 100, already checked */
  readonly winRate: number;
}

/** Shows the prompt until the edge is ready, then the simulator. */
export function SimulatorPanel(props: SimulatorPanelProps): ReactNode {
  const { analysis, t } = props;
  const winRate = analysis.trade.winRate;
  const edgeReady = analysis.edge.status === "ok" && analysis.winRateError === null;
  if (!edgeReady || winRate === null) {
    return <p className="trade-sim-prompt">{t("trade.sim.prompt")}</p>;
  }
  return <SimulatorResults {...props} winRate={winRate} />;
}

function errorText(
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
  dispatch,
  disabled,
  currencySymbol,
  fmt,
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

  let results: ReactNode = null;
  if (list !== null && summary !== null) {
    const share = hitShare(list, checkLength);
    const loss = streakLoss(summary.high, analysis.position.netStopLoss);
    const lossPercent = streakLossPercent(loss, analysis.trade.account);
    const amount = currencySymbol + fmt(loss, 2);
    results = (
      <div className="trade-sim-results">
        <p className="trade-sim-result">
          {fillTemplate(t("trade.sim.result.median"), { streak: fmt(summary.median, 0) })}
        </p>
        <p className="trade-sim-result">
          {fillTemplate(t("trade.sim.result.high"), { streak: fmt(summary.high, 0) })}
        </p>
        <p className="trade-sim-result">
          {fillTemplate(t("trade.sim.result.longest"), { streak: fmt(summary.max, 0) })}
        </p>
        <p className="trade-sim-result">
          {fillTemplate(t("trade.sim.result.chance"), {
            share: fmt(share, 1),
            length: fmt(checkLength, 0),
          })}
        </p>
        <p className="trade-sim-result">
          {fillTemplate(t("trade.sim.result.loss"), {
            streak: fmt(summary.high, 0),
            amount,
            percent: fmt(lossPercent, 2),
          })}
        </p>
        <p className="trade-sim-note">
          {fillTemplate(t("trade.sim.runs-note"), { runs: fmt(RUN_COUNT, 0) })}
        </p>
      </div>
    );
  }

  return (
    <div className="trade-sim">
      <p>{t("trade.sim.intro")}</p>
      <NumberField
        label={t("trade.sim.field.trades")}
        value={tradesText}
        error={errorText(errors, "sim:trades-invalid", t)}
        disabled={disabled}
        onChange={(text) => {
          dispatch({ type: "edit", field: "simTrades", text });
        }}
      />
      <NumberField
        label={t("trade.sim.field.streak")}
        value={streakText}
        error={errorText(errors, "sim:streak-invalid", t)}
        disabled={disabled}
        onChange={(text) => {
          dispatch({ type: "edit", field: "simStreak", text });
        }}
      />
      <Button
        disabled={disabled}
        onClick={() => {
          dispatch({ type: "run-again" });
        }}
      >
        {t("trade.sim.run-again")}
      </Button>
      {results}
      <p>{t("trade.sim.assumption-independent")}</p>
      <p>{t("trade.sim.assumption-fixed-size")}</p>
      <p>{t("trade.edge.assumption-typed")}</p>
      <p>{t("trade.sim.assumption-win-rate-step")}</p>
    </div>
  );
}
