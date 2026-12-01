import { useEffect, useId, useLayoutEffect, useMemo, useReducer, useState } from "react";
import type { ReactNode } from "react";
import { AppRoot, LanguageToggle, Shell, useLessonEngine, useTranslate } from "skeleton/react";
import { startAmbience } from "skeleton/tones";
import { analyseTrade } from "../src/analyse";
import { breakEvenWorking } from "../src/break-even-working";
import { isStopTooTight } from "../src/stop-too-tight";
import { CURRENCY_KEY } from "../src/currency";
import { hiddenTexts } from "../src/learn/hiding";
import { LEARN_HIDDEN_KEY } from "../src/learn/keys";
import { ruleKey } from "../src/rule-errors";
import { AssumptionsList } from "./assumptions-list";
import { BreakEvenPanel } from "./break-even-panel";
import { EdgePanel } from "./edge-panel";
import { StoneArea } from "./stone-area";
import { VerdictCard } from "./verdict-card";
import { ChargesTable } from "./charges-table";
import { ChargeSummary } from "./charge-summary";
import { NotesPanel } from "./notes-panel";
import { OutputsPanel } from "./outputs-panel";
import { errorMap } from "./field-errors";
import { createFormatter } from "./display";
import { formReducer, initialForm } from "./form-state";
import { MoreInputs, PositionInputs } from "./position-inputs";
import { toRaw, toSimRaw } from "./read-field";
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
import { MuteButton } from "./mute-button";
import { useLearningSounds } from "./use-learning-sounds";
import { useWarningBell } from "./use-warning-bell";
import { TradeFooter } from "./trade-footer";
import { Tiles } from "./tiles";
import { hiddenSpotOnTab } from "./hidden-note";
import { HIDDEN_NOTE_KEY } from "../src/trade-keys";
import { PriceChart } from "./price-chart";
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
  const [form, dispatchForm] = useReducer(formReducer, undefined, initialForm);
  const analysis = useMemo(() => analyseTrade(toRaw(form)), [form]);
  // The same position with the Simulate tab win rate. Everything else in it equals `analysis`.
  const simAnalysis = useMemo(() => analyseTrade(toSimRaw(form)), [form]);
  // Every input goes through this dispatch, which decides the warning bell in the input path.
  const dispatch = useWarningBell(form, analysis, dispatchForm);
  const errors = useMemo(() => errorMap(analysis.kind === "invalid" ? analysis.errors : []), [analysis]);

  const [session, setSession] = useState<Session>(() => createSession(analysis, "en"));
  const [learning, setLearning] = useState(false);
  const [tab, setTab] = useState<TabId>("check");
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const assumptionsId = useId();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreId = useId();
  const { engine, catalogues } = session;
  const engineState = useLessonEngine(engine).state;
  useLearningSounds(engine);
  // The opening and the drone start once, on the first click. Cleanup removes both listeners.
  useEffect(() => startAmbience(), []);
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
  const simWinRateError =
    simAnalysis.kind === "ready" && simAnalysis.winRateError !== null
      ? t(ruleKey(simAnalysis.winRateError.code))
      : null;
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
            <MuteButton t={t} />
          </>
        }
        stageLabel={t("trade.shell.stage-label")}
        cardLabel={t("trade.shell.card-label")}
        stage={
          <>
            <fieldset className={cardOff(check, "trade-form")} disabled={started}>
              <legend>{t("trade.app.section.position")}</legend>
              <PositionInputs form={form} dispatch={dispatch} errors={errors} t={t} started={started} stopTooTight={stopTooTight} />
            </fieldset>
            <div className={cardOff(check, "trade-details trade-more")}>
              <DetailsButton
                label={t("trade.inputs.more")}
                open={moreOpen}
                controls={moreId}
                onToggle={() => {
                  setMoreOpen((was) => !was);
                }}
              />
              <DetailsBlock id={moreId} open={moreOpen}>
                <fieldset className="trade-form-more" disabled={started}>
                  {form.touched ? null : <p className="trade-example-label">{t("trade.example.label")}</p>}
                  <button
                    type="button"
                    className="trade-reset"
                    onClick={() => {
                      dispatch({ type: "reset" });
                    }}
                  >
                    {t("trade.example.reset")}
                  </button>
                  <MoreInputs form={form} dispatch={dispatch} errors={errors} t={t} />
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
              </DetailsBlock>
            </div>
            <div className={cardOff(check, "trade-stage-actions")}>
              <Details label={fillTemplate(t("trade.details.warning-limits"), { count: String(WARNING_IDS.length) })}>
                <fieldset className="trade-form-thresholds" disabled={started}>
                  <ThresholdsPanel form={form} dispatch={dispatch} errors={errors} t={t} />
                </fieldset>
              </Details>
              <div className="trade-details">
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
            </div>
            {simAnalysis.kind === "ready" ? (
              <SimStage
                analysis={simAnalysis}
                winRateText={form.simWinRate}
                winRateError={simWinRateError}
                tradesText={form.simTrades}
                streakText={form.simStreak}
                dispatch={dispatch}
                disabled={started}
                currencySymbol={t(CURRENCY_KEY[simAnalysis.trade.profile])}
                fmt={fmt}
                t={t}
                shown={tab === "simulate"}
              />
            ) : null}
          </>
        }
        card={
          <>
            {analysis.kind === "ready" ? (
              <VerdictCard warnings={analysis.warnings} fmt={fmt} stopTooTight={stopTooTight} tabOff={!check} t={t} />
            ) : null}
            {analysis.kind === "invalid" && tab !== "learn" ? (
              <p className="trade-results-invalid">{t("trade.results.invalid")}</p>
            ) : null}
            {analysis.kind === "zero-shares" ? (
              <ul className={cardOff(check, "trade-zero-shares")}>
                {analysis.view.causes.map((cause) => (
                  <li key={cause}>{t("trade.shares-zero." + cause)}</li>
                ))}
              </ul>
            ) : null}
            {/* Card column order (Requirement 137): Verdict_Card, tiles, price ladder and checks, then the other stones. */}
            {analysis.kind === "ready" ? (
              <div className={cardOff(check, "trade-overview")}>
                {check && hiddenSpotOnTab(tab, analysis, fmt, stopTooTight, t) ? (
                  <p className="trade-hidden-note">{t(HIDDEN_NOTE_KEY)}</p>
                ) : null}
                <Tiles
                  position={analysis.position}
                  breakEven={analysis.breakEven}
                  buyPrice={analysis.trade.buyPrice}
                  currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
                  fmt={fmt}
                  stopTooTight={stopTooTight}
                  t={t}
                />
              </div>
            ) : null}
            {analysis.kind === "ready" ? (
              <div className={cardOff(check, "trade-chart-row")}>
                <PriceChart
                  position={analysis.position}
                  breakEven={analysis.breakEven}
                  buyPrice={analysis.trade.buyPrice}
                  target={analysis.trade.target}
                  stop={analysis.trade.stop}
                  currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
                  fmt={fmt}
                  stopTooTight={stopTooTight}
                  t={t}
                  working={{
                    shares: analysis.position.shares,
                    grossTargetProfit: analysis.position.grossTargetProfit,
                    costAtTarget: analysis.position.atTarget.roundTripTotal,
                    priceRisk: analysis.position.priceRisk,
                    costAtStop: analysis.position.atStop.roundTripTotal,
                    buyCharges: analysis.position.atTarget.buySideTotal,
                    breakEven:
                      analysis.breakEven.status === "found"
                        ? breakEvenWorking(
                            {
                              profile: analysis.trade.profile,
                              settings: analysis.trade.settings,
                              shares: analysis.position.shares,
                              buyPrice: analysis.trade.buyPrice,
                            },
                            analysis.position.atTarget.buySideTotal,
                            analysis.breakEven.price,
                          )
                        : null,
                  }}
                />
                <ChecksList
                  warnings={analysis.warnings}
                  fmt={fmt}
                  stopTooTight={stopTooTight}
                  t={t}
                  sentences={{
                    position: analysis.position,
                    account: analysis.trade.account,
                    currencySymbol: t(CURRENCY_KEY[analysis.trade.profile]),
                  }}
                  action={
                    <ChargeSummary
                      atTarget={analysis.position.atTarget}
                      atStop={analysis.position.atStop}
                      currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
                      fmt={fmt}
                      headingId="trade-charges-title"
                      t={t}
                    />
                  }
                />
              </div>
            ) : null}
            {analysis.kind === "ready" ? (
              <StoneArea warnings={analysis.warnings} fmt={fmt} stopTooTight={stopTooTight} tabOff={!check} t={t} />
            ) : null}
            {simAnalysis.kind === "ready" ? (
              <section
                className={cardOff(tab === "simulate", "trade-sim-section")}
                aria-labelledby="trade-sim-title"
              >
                <h2 id="trade-sim-title">{t("trade.app.section.simulator")}</h2>
                <SimulatorPanel
                  analysis={simAnalysis}
                  tradesText={form.simTrades}
                  streakText={form.simStreak}
                  seedCounter={form.seedCounter}
                  dispatch={dispatch}
                  disabled={started}
                  currencySymbol={t(CURRENCY_KEY[simAnalysis.trade.profile])}
                  fmt={fmt}
                  hiddenNote={tab === "simulate" && hiddenSpotOnTab(tab, simAnalysis, fmt, stopTooTight, t)}
                  t={t}
                />
              </section>
            ) : null}
            <div className={off(tab === "learn")}>
              <LearnPanel
                session={session}
                learning={learning}
                started={started}
                completed={engineState.phase === "completed"}
                onStart={() => {
                  restart(true);
                }}
                onLeave={() => {
                  restart(false);
                }}
                fmt={fmt}
                t={t}
              />
            </div>
          </>
        }
        footer={
          <>
            <TradeFooter profile={footerProfile} shown={check} t={t} />
            {/* Requirement 142: after the first footer line come the four sections, then the statements. */}
            {analysis.kind === "ready" ? (
            <div className={cardOff(check, "trade-footer-sections")}>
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
                <h2 id="trade-charges-title" tabIndex={-1}>
                  {t("trade.app.section.charges")}
                </h2>
                {/* Both full tables are always shown. The summary link in the Checks panel goes here. */}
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
                  fmt={fmt}
                  t={t}
                />
              </section>
            </div>
            ) : null}
            {analysis.kind === "ready" ? (
              <div className={cardOff(check, "trade-footer-statements")}>
                <NotesPanel profile={analysis.trade.profile} t={t} />
              </div>
            ) : null}
            <SimFooter profile={footerProfile} shown={tab === "simulate"} t={t} />
          </>
        }
      />
    </AppRoot>
  );
}
