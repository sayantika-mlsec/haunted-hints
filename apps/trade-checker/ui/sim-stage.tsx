import type { Dispatch, ReactNode } from "react";
import { Button } from "skeleton/react";
import type { ReadyAnalysis } from "../src/learn/run-entries";
import { LEARN_HIDDEN_KEY } from "../src/learn/keys";
import { fillTemplate } from "../src/learn/templates";
import { RUN_COUNT } from "../src/simulator/constants";
import { streakLossPercent } from "../src/simulator/figures";
import { validateSimInput } from "../src/simulator/validate";
import { splitSign } from "./display";
import type { Formatter } from "./display";
import { NumberField } from "./fields";
import type { FormAction } from "./form-state";
import { isHiddenAnswer, symbolFor, valueClass } from "./hidden-answer";
import { MONEY_DECIMALS } from "./money-decimals";
import { readCount } from "./sim-inputs";
import { errorText, readyWinRate } from "./simulator-panel";
import { WinRateField } from "./win-rate-field";

export interface SimStageProps {
  readonly analysis: ReadyAnalysis;
  readonly winRateText: string;
  /** Translated error text for the win rate, or null. */
  readonly winRateError: string | null;
  readonly tradesText: string;
  readonly streakText: string;
  readonly dispatch: Dispatch<FormAction>;
  /** true while a learning problem has started */
  readonly disabled: boolean;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
  /** true on the Simulate tab. Elsewhere the block stays mounted but hidden, and holds no win-rate box. */
  readonly shown: boolean;
}

interface MoneyFactProps {
  readonly className: string;
  readonly label: string;
  readonly value: number;
  readonly currencySymbol: string;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

/** One money figure. The hidden-answer label gets no currency symbol. */
function MoneyFact({ className, label, value, currencySymbol, fmt, t }: MoneyFactProps): ReactNode {
  const text = fmt(value, MONEY_DECIMALS);
  const shown = splitSign(text);
  const symbol = symbolFor(text, currencySymbol, t);
  return (
    <p className={"trade-sim-fact " + className}>
      <span className="trade-sim-fact-label">{label}</span>{" "}
      <span className="trade-sim-fact-value">
        {shown.sign === "" ? null : <span className="trade-sign">{shown.sign}</span>}
        {symbol === "" ? null : <span className="trade-currency">{symbol}</span>}
        <span className={valueClass("trade-number", text, t)}>{shown.digits}</span>
      </span>
    </p>
  );
}

interface RiskFactProps {
  /** Net loss of one trade at the stop, after costs. */
  readonly lossSize: number;
  readonly account: number;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

/** Read-only row: the loss size as a share of the account. The hidden-answer label stands alone while the loss size is hidden. */
function RiskFact({ lossSize, account, fmt, t }: RiskFactProps): ReactNode {
  const lossHidden = isHiddenAnswer(fmt(lossSize, MONEY_DECIMALS), t);
  const percent = lossHidden ? t(LEARN_HIDDEN_KEY) : fmt(streakLossPercent(lossSize, account), 2);
  const value = isHiddenAnswer(percent, t) ? percent : fillTemplate(t("trade.sim.risk-per-trade"), { percent });
  return (
    <p className="trade-sim-fact trade-sim-risk-fact">
      <span className="trade-sim-fact-label">{t("trade.sim.stage.risk-per-trade")}</span>{" "}
      <span className={valueClass("trade-sim-risk-value", value, t)}>{value}</span>
    </p>
  );
}

/**
 * The Stage of the Simulate tab. It holds the inputs: the win-rate box (its own value), Win size,
 * Loss size, Trades per run, Check length, Runs and Run again. It only validates the two counts.
 * The Card runs the simulation. The seed counter lives in the form state, so Run again is one
 * action and the Card reads the same counter.
 */
export function SimStage({
  analysis,
  winRateText,
  winRateError,
  tradesText,
  streakText,
  dispatch,
  disabled,
  currencySymbol,
  fmt,
  t,
  shown,
}: SimStageProps): ReactNode {
  const ready = readyWinRate(analysis) !== null;
  const errors = validateSimInput(readCount(tradesText), readCount(streakText));
  return (
    <div className={shown ? "trade-sim-stage" : "trade-sim-stage trade-tab-off"}>
      <p className="trade-sim-note">{t("trade.sim.stage.note")}</p>
      {shown ? (
        <WinRateField
          winRateText={winRateText}
          winRateError={winRateError}
          dispatch={dispatch}
          disabled={disabled}
          field="simWinRate"
          labelKey="trade.sim.field.win-rate"
          t={t}
        />
      ) : null}
      {ready ? (
        <>
          <MoneyFact
            className="trade-sim-win-size"
            label={t("trade.sim.stage.win-size")}
            value={analysis.position.netTargetProfit}
            currencySymbol={currencySymbol}
            fmt={fmt}
            t={t}
          />
          <MoneyFact
            className="trade-sim-loss-size"
            label={t("trade.sim.stage.loss-size")}
            value={analysis.position.netStopLoss}
            currencySymbol={currencySymbol}
            fmt={fmt}
            t={t}
          />
          <RiskFact lossSize={analysis.position.netStopLoss} account={analysis.trade.account} fmt={fmt} t={t} />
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
          <p className="trade-sim-fact trade-sim-runs">
            <span className="trade-sim-fact-label">{t("trade.sim.stage.runs")}</span>{" "}
            <span className="trade-sim-fact-value">{fmt(RUN_COUNT, 0)}</span>
          </p>
          <Button
            disabled={disabled}
            onClick={() => {
              dispatch({ type: "run-again" });
            }}
          >
            {t("trade.sim.run-again")}
          </Button>
        </>
      ) : null}
    </div>
  );
}
