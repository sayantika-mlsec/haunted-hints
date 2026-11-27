import { useId, useLayoutEffect, useMemo, useReducer, useState } from "react";
import type { ReactNode } from "react";
import { AppRoot, LanguageToggle, Shell, useLessonEngine, useTranslate } from "skeleton/react";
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
import { SettingsPanel, ThresholdsPanel } from "./settings-panel";
import { Details, DetailsBlock, DetailsButton } from "./details-button";
import { fillTemplate } from "../src/learn/templates";
import { ASSUMPTIONS } from "../src/assumptions";
import { WARNING_IDS } from "../src/trade-types";
import { SimulatorPanel } from "./simulator-panel";
import { SimStage } from "./sim-stage";
import { SimFooter } from "./sim-footer";
import { Sliders } from "./sliders";
import { PROFILES } from "../fees/types";
import { MarketToggle, US_PROFILE } from "./market-toggle";
import { TradeFooter } from "./trade-footer";
import { Tiles } from "./tiles";
import { PriceLadder } from "./price-ladder";
import { ChecksList } from "./checks-list";
import { Tabs } from "./tabs";
import type { TabId } from "./tabs";

/** Every panel stays mounted. The class hides the panels of the tabs that are not showing. */
function off(shown: boolean): string | undefined {
  return shown ? undefined : "trade-tab-off";
}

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
  const [tab, setTab] = useState<TabId>("check");
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const assumptionsId = useId();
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

  const winRateError =
    analysis.kind === "ready" && analysis.winRateError !== null ? t(ruleKey(analysis.winRateError.code)) : null;
  const check = tab === "check";
  const footerProfile = PROFILES.find((id) => id === form.profile) ?? US_PROFILE;
  const cardOff = (own: boolean, base: string): string => (own ? base : base + " trade-tab-off");
  return (
    <AppRoot engine={engine}>
      <Shell
        moon
        title={title}
        subtitle={t("trade.subtitle." + tab)}
        nav={<Tabs active={tab} onSelect={setTab} t={t} />}
        navLabel={t("trade.tabs.label")}
        toggles={
          <>
            <MarketToggle
              profile={PROFILES.find((id) => id === form.profile) ?? US_PROFILE}
              disabled={started}
              onSelect={(profile) => {
                dispatch({ type: "edit", field: "profile", text: profile });
              }}
              t={t}
            />
            <LanguageToggle engine={engine} catalogues={catalogues} />
          </>
        }
        stageLabel={t("trade.shell.stage-label")}
        cardLabel={t("trade.shell.card-label")}
        stage={
          <>
            {form.touched ? null : <p className={cardOff(check, "trade-example-label")}>{t("trade.example.label")}</p>}
            <fieldset className={cardOff(check, "trade-form")} disabled={started}>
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
              <PositionInputs form={form} dispatch={dispatch} errors={errors} t={t} started={started} stopTooTight={stopTooTight} />
              <Sliders
                form={form}
                dispatch={dispatch}
                buyPriceInvalid={errors.has("$.buyPrice")}
                disabled={started}
                fmt={fmt}
                t={t}
              />
              <SettingsPanel form={form} dispatch={dispatch} errors={errors} t={t} />
              <Details label={fillTemplate(t("trade.details.warning-limits"), { count: String(WARNING_IDS.length) })}>
                <ThresholdsPanel form={form} dispatch={dispatch} errors={errors} t={t} />
              </Details>
            </fieldset>
            <div className={cardOff(check, "trade-details")}>
              <DetailsButton
                label={fillTemplate(t("trade.details.assumptions"), { count: String(ASSUMPTIONS.length) })}
                open={assumptionsOpen}
                controls={assumptionsId}
                onToggle={() => {
                  setAssumptionsOpen((was) => !was);
                }}
              />
              <DetailsBlock id={assumptionsId} open={assumptionsOpen}>
                <div
                  className="trade-assumptions-scroll"
                  tabIndex={0}
                  role="region"
                  aria-label={fillTemplate(t("trade.details.assumptions"), { count: String(ASSUMPTIONS.length) })}
                >
                  <AssumptionsList t={t} />
                </div>
              </DetailsBlock>
            </div>
            {analysis.kind === "ready" ? (
              <SimStage
                analysis={analysis}
                winRateText={form.winRate}
                winRateError={winRateError}
                tradesText={form.simTrades}
                streakText={form.simStreak}
                dispatch={dispatch}
                disabled={started}
                currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
                fmt={fmt}
                t={t}
                shown={tab === "simulate"}
              />
            ) : null}
          </>
        }
        card={
          <>
            {analysis.kind === "zero-shares" ? (
              <ul className={cardOff(check, "trade-zero-shares")}>
                {analysis.view.causes.map((cause) => (
                  <li key={cause}>{t("trade.shares-zero." + cause)}</li>
                ))}
              </ul>
            ) : null}
            {analysis.kind === "ready" ? (
              <section className={cardOff(check, "trade-warnings-section")} aria-labelledby="trade-warnings-title">
                <h2 id="trade-warnings-title">{t("trade.app.section.warnings")}</h2>
                <WarningsPanel warnings={analysis.warnings} fmt={fmt} stopTooTight={stopTooTight} t={t} />
              </section>
            ) : null}
            {analysis.kind === "ready" ? (
              <div className={cardOff(check, "trade-overview")}>
                <Tiles
                  position={analysis.position}
                  breakEven={analysis.breakEven}
                  buyPrice={analysis.trade.buyPrice}
                  currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
                  fmt={fmt}
                  stopTooTight={stopTooTight}
                  t={t}
                />
                <div className="trade-ladder-checks">
                  <PriceLadder
                    position={analysis.position}
                    breakEven={analysis.breakEven}
                    buyPrice={analysis.trade.buyPrice}
                    target={analysis.trade.target}
                    stop={analysis.trade.stop}
                    currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
                    fmt={fmt}
                    t={t}
                  />
                  <ChecksList warnings={analysis.warnings} fmt={fmt} stopTooTight={stopTooTight} t={t} />
                </div>
              </div>
            ) : null}
            {analysis.kind === "ready" ? (
              <section
                className={cardOff(tab === "simulate", "trade-sim-section")}
                aria-labelledby="trade-sim-title"
              >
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
            <div className={off(tab === "learn")}>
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
            </div>
          </>
        }
        below={
          analysis.kind === "ready" ? (
            <>
              <section className={cardOff(check, "trade-outputs")} aria-labelledby="trade-outputs-title">
                <h2 id="trade-outputs-title">{t("trade.app.section.outputs")}</h2>
                <OutputsPanel
                  position={analysis.position}
                  currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
                  fmt={fmt}
                  stopTooTight={stopTooTight}
                  t={t}
                />
              </section>
              <section className={cardOff(check, "trade-charges-section")} aria-labelledby="trade-charges-title">
                <h2 id="trade-charges-title">{t("trade.app.section.charges")}</h2>
                <Details label={t("trade.details.show-charges")}>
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
                </Details>
              </section>
              <section className={cardOff(check, "trade-break-even-section")} aria-labelledby="trade-break-even-title">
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
              <section className={cardOff(check, "trade-edge-section")} aria-labelledby="trade-edge-title">
                <h2 id="trade-edge-title">{t("trade.app.section.edge")}</h2>
                <EdgePanel
                  winRateText={form.winRate}
                  winRateError={winRateError}
                  edge={analysis.edge}
                  currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
                  dispatch={dispatch}
                  disabled={started}
                  showWinRate={tab !== "simulate"}
                  fmt={fmt}
                  t={t}
                />
              </section>
            </>
          ) : undefined
        }
        footer={
          <>
            <TradeFooter
              profile={footerProfile}
              shown={check}
              t={t}
              statements={analysis.kind === "ready" ? <NotesPanel profile={analysis.trade.profile} t={t} /> : null}
            />
            <SimFooter profile={footerProfile} shown={tab === "simulate"} t={t} />
          </>
        }
      />
    </AppRoot>
  );
}
