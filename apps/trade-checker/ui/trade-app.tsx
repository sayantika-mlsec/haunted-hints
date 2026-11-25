import { useLayoutEffect, useMemo, useReducer, useState } from "react";
import type { ReactNode } from "react";
import { AppRoot, LanguageToggle, useLessonEngine, useTranslate } from "skeleton/react";
import { analyseTrade } from "../src/analyse";
import { isStopTooTight } from "../src/stop-too-tight";
import { CURRENCY_KEY } from "../src/currency";
import { hiddenTexts } from "../src/learn/hiding";
import { LEARN_HIDDEN_KEY } from "../src/learn/keys";
import { ruleKey } from "../src/rule-errors";
import { AssumptionsList } from "./assumptions-list";
import { BreakEvenPanel } from "./break-even-panel";
import { EdgePanel } from "./edge-panel";
import { WarningsPanel } from "./warnings-panel";
import { ChargesTable } from "./charges-table";
import { NotesPanel } from "./notes-panel";
import { OutputsPanel } from "./outputs-panel";
import { errorMap } from "./field-errors";
import { createFormatter } from "./display";
import { formReducer, initialForm } from "./form-state";
import { PositionInputs } from "./position-inputs";
import { toRaw } from "./read-field";
import { LearnPanel } from "./learn-panel";
import { analysisKey, createSession, isEnded } from "./session";
import type { Session } from "./session";
import { SettingsPanel } from "./settings-panel";
import { SimulatorPanel } from "./simulator-panel";
import { Sliders } from "./sliders";

const NO_HIDDEN: ReadonlySet<string> = new Set();

export interface TradeAppProps {
  applyTitle: (title: string) => void;
}

export function TradeApp({ applyTitle }: TradeAppProps): ReactNode {
  const [form, dispatch] = useReducer(formReducer, undefined, initialForm);
  const analysis = useMemo(() => analyseTrade(toRaw(form)), [form]);
  const errors = useMemo(() => errorMap(analysis.kind === "invalid" ? analysis.errors : []), [analysis]);

  const [session, setSession] = useState<Session>(() => createSession(analysis, "en"));
  const [learning, setLearning] = useState(false);
  const { engine, catalogues } = session;
  const engineState = useLessonEngine(engine).state;
  const started = learning && !isEnded(engineState);

  // Rebuild when a learning input changed. Never while started, and not when a problem ends.
  if (!started && analysisKey(analysis) !== session.key) {
    setSession(createSession(analysis, engineState.language));
    setLearning(false);
  }

  const t = useTranslate(engine, catalogues);
  const title = t("trade.app.title");
  useLayoutEffect(() => {
    applyTitle(title);
  }, [applyTitle, title]);

  // Start and Leave both build a fresh engine from the current analysis, in the current language.
  const restart = (nextLearning: boolean): void => {
    setSession(createSession(analysis, engineState.language));
    setLearning(nextLearning);
  };
  const hidden = started && session.plan !== null ? hiddenTexts(session.plan.steps, engineState) : NO_HIDDEN;
  const fmt = createFormatter(hidden, t(LEARN_HIDDEN_KEY));
  const stopTooTight =
    analysis.kind === "ready" && isStopTooTight(analysis.position.atStop.roundTripTotal, analysis.position.priceRisk);

  return (
    <AppRoot engine={engine}>
      <h1 className="hh-pumpkin">{title}</h1>
      <LanguageToggle engine={engine} catalogues={catalogues} />
      {form.touched ? null : <p className="trade-example-label">{t("trade.example.label")}</p>}
      <fieldset className="trade-form" disabled={started}>
        <legend>{t("trade.app.section.position")}</legend>
        <button
          type="button"
          className="trade-reset"
          onClick={() => {
            dispatch({ type: "reset" });
          }}
        >
          {t("trade.example.reset")}
        </button>
        <PositionInputs form={form} dispatch={dispatch} errors={errors} t={t} />
        <Sliders
          form={form}
          dispatch={dispatch}
          buyPriceInvalid={errors.has("$.buyPrice")}
          disabled={started}
          fmt={fmt}
          t={t}
        />
        <SettingsPanel form={form} dispatch={dispatch} errors={errors} t={t} />
      </fieldset>
      {analysis.kind === "zero-shares" ? (
        <ul className="trade-zero-shares">
          {analysis.view.causes.map((cause) => (
            <li key={cause}>{t("trade.shares-zero." + cause)}</li>
          ))}
        </ul>
      ) : null}
      {analysis.kind === "ready" ? (
        <section className="trade-outputs" aria-labelledby="trade-outputs-title">
          <h2 id="trade-outputs-title">{t("trade.app.section.outputs")}</h2>
          <OutputsPanel
            position={analysis.position}
            currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
            fmt={fmt}
            stopTooTight={stopTooTight}
            t={t}
          />
        </section>
      ) : null}
      {analysis.kind === "ready" ? (
        <section className="trade-charges-section" aria-labelledby="trade-charges-title">
          <h2 id="trade-charges-title">{t("trade.app.section.charges")}</h2>
          <ChargesTable
            captionKey="trade.output.charges-at-target"
            side={analysis.position.atTarget}
            currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
            fmt={fmt}
            t={t}
          />
          <ChargesTable
            captionKey="trade.output.charges-at-stop"
            side={analysis.position.atStop}
            currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
            fmt={fmt}
            t={t}
          />
        </section>
      ) : null}
      {analysis.kind === "ready" ? (
        <section className="trade-break-even-section" aria-labelledby="trade-break-even-title">
          <h2 id="trade-break-even-title">{t("trade.app.section.break-even")}</h2>
          <BreakEvenPanel
            profile={analysis.trade.profile}
            breakEven={analysis.breakEven}
            winRate={analysis.breakEvenWinRate}
            currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
            fmt={fmt}
            t={t}
          />
        </section>
      ) : null}
      {analysis.kind === "ready" ? (
        <section className="trade-warnings-section" aria-labelledby="trade-warnings-title">
          <h2 id="trade-warnings-title">{t("trade.app.section.warnings")}</h2>
          <WarningsPanel warnings={analysis.warnings} fmt={fmt} stopTooTight={stopTooTight} t={t} />
        </section>
      ) : null}
      {analysis.kind === "ready" ? (
        <section className="trade-edge-section" aria-labelledby="trade-edge-title">
          <h2 id="trade-edge-title">{t("trade.app.section.edge")}</h2>
          <EdgePanel
            winRateText={form.winRate}
            winRateError={analysis.winRateError === null ? null : t(ruleKey(analysis.winRateError.code))}
            edge={analysis.edge}
            currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
            dispatch={dispatch}
            disabled={started}
            fmt={fmt}
            t={t}
          />
        </section>
      ) : null}
      {analysis.kind === "ready" ? (
        <section className="trade-sim-section" aria-labelledby="trade-sim-title">
          <h2 id="trade-sim-title">{t("trade.app.section.simulator")}</h2>
          <SimulatorPanel
            analysis={analysis}
            tradesText={form.simTrades}
            streakText={form.simStreak}
            seedCounter={form.seedCounter}
            dispatch={dispatch}
            disabled={started}
            currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
            fmt={fmt}
            t={t}
          />
        </section>
      ) : null}
      <LearnPanel
        session={session}
        learning={learning}
        started={started}
        onStart={() => {
          restart(true);
        }}
        onLeave={() => {
          restart(false);
        }}
        t={t}
      />
      {analysis.kind === "ready" ? <NotesPanel profile={analysis.trade.profile} t={t} /> : null}
      <AssumptionsList t={t} />
    </AppRoot>
  );
}
