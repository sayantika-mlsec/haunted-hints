import { useEffect, useId, useRef } from "react";
import type { LessonEngine } from "../engine";
import type { Catalogues, LessonConfig } from "../types";
import { displayNumber } from "../index";
import { useLessonEngine, useTranslate } from "../react";
import type { LessonEngineBinding } from "../react";
import { findProblem, findStep, readPractise, unitOptions } from "./practise-config";
import { Button } from "./button";
import { CandleRow } from "./candle-row";
import { ICON_CHECK, Icon } from "./icon";
import { AnswerForm, BudgetDisplay, FeedbackPanel, RevealedStepDisplay } from "./practise-parts";
import type { Translate } from "./practise-parts";

// Integer 0..20. No default: the App decides per id.
export type DecimalsFor = (id: string) => number;

export interface PractisePanelProps {
  engine: LessonEngine;
  catalogues: Catalogues;
  lesson: LessonConfig;
  decimalsFor: DecimalsFor;
  // Optional. Off when absent. When set, the text is shown as a span inside the current hint paragraph.
  hintHeading?: string | null;
  // Optional. Off when absent. The markup is then the same as without this prop.
  assumptionFold?: AssumptionFold;
  // Optional. Off when absent. The markup is then the same as without this prop.
  stepGivens?: StepGivens;
  // Optional. Off when absent. The markup is then the same as without this prop.
  currencyFirst?: CurrencyFirst;
}

// With this option on, a given whose unit is `symbol` shows the symbol before its number with no gap,
// and a step whose answer unit is `symbol` starts its unit box on the symbol on every try.
// A step whose answer has no unit shows no unit box.
export interface CurrencyFirst {
  symbol: string;
}

// One extra given of a step, already formatted by the App. `hidden` is true when the text is the placeholder.
export interface StepGivenView {
  id: string;
  labelKey: string;
  text: string;
  unit: string | null;
  hidden: boolean;
}

// The extra givens of each step, by step id. They show after the base givens while that step is current.
// `hiddenClass` is added to the value span of a given whose text is the placeholder.
export interface StepGivens {
  byStep: Readonly<Record<string, readonly StepGivenView[]>>;
  hiddenClass?: string;
}

// Folds the assumption texts. `keepKey` is the one text that stays on screen. Every other
// text sits in one block that carries `id` and the hidden attribute while `open` is false.
export interface AssumptionFold {
  open: boolean;
  keepKey: string;
  id: string;
}

interface ActivePanelProps {
  binding: LessonEngineBinding;
  t: Translate;
  lesson: LessonConfig;
  decimalsFor: DecimalsFor;
  hintHeading?: string | null;
  assumptionFold?: AssumptionFold;
  stepGivens?: StepGivens;
  currencyFirst?: CurrencyFirst;
}

// With the fold on, the top level keeps one heading and one list, so the order of the
// headings and lists in the panel does not change.
function FoldedAssumptions({ t, keys, fold }: { t: Translate; keys: readonly string[]; fold: AssumptionFold }) {
  const kept = keys.filter((key) => key === fold.keepKey);
  const others = keys.filter((key) => key !== fold.keepKey);
  const otherItems = others.map((key) => <li key={key}>{t(key)}</li>);
  const heading = t("ui.practise.assumptions");
  if (kept.length === 0) {
    // Nothing stays on screen: the heading and the list are both hidden while closed.
    return (
      <>
        <h3 className="hh-subheading" hidden={!fold.open}>
          {heading}
        </h3>
        <ul id={fold.id} hidden={!fold.open}>
          {otherItems}
        </ul>
      </>
    );
  }
  return (
    <>
      <h3 className="hh-subheading">{heading}</h3>
      <ul>
        {kept.map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
        {others.length === 0 ? null : (
          <li id={fold.id} className="hh-practise__fold" hidden={!fold.open}>
            <ul>{otherItems}</ul>
          </li>
        )}
      </ul>
    </>
  );
}

function ActivePanel({ binding, t, lesson, decimalsFor, hintHeading, assumptionFold, stepGivens, currencyFirst }: ActivePanelProps) {
  // The step-count check runs here and is never skipped (R9.3).
  const problem = findProblem(lesson, readPractise(binding.state).problemId);
  const s = readPractise(binding.state, problem.steps.length);
  const step = findStep(problem, s.stepId);
  const stepKey = `${s.problemId}/${s.stepId}`;
  const locked = s.answerState === "correct" || s.answerState === "revealed";
  const titleId = useId();
  const messageId = useId();
  const messageShown = Boolean(binding.state.feedback?.messageKey);
  const promptRef = useRef<HTMLHeadingElement | null>(null);

  const advanceRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const prompt = promptRef.current;
    prompt?.focus();
    // The answer form follows the prompt. The smallest scroll keeps it on screen. jsdom has no scrollIntoView.
    const form = prompt?.nextElementSibling;
    if (form instanceof HTMLFormElement && typeof form.scrollIntoView === "function") {
      form.scrollIntoView({ block: "nearest" });
    }
  }, [stepKey]);

  // New feedback on an open step: the smallest scroll keeps the feedback box on screen. Focus does not move.
  // A locked step is handled by the Advance scroll below. jsdom has no scrollIntoView, so a missing method is skipped.
  const feedback = binding.state.feedback;
  useEffect(() => {
    if (feedback === null || locked) return;
    const region = promptRef.current?.parentElement?.querySelector(".hh-feedback");
    if (region instanceof HTMLElement && typeof region.scrollIntoView === "function") {
      region.scrollIntoView({ block: "nearest" });
    }
  }, [feedback, locked]);

  // Runs after the prompt effect, so a locked Step moves focus to Advance.
  useEffect(() => {
    const advance = advanceRef.current;
    if (locked && advance !== null) {
      // preventScroll stops the browser centring the button. The smallest scroll keeps it in view.
      // jsdom has no scrollIntoView, so a missing method is skipped.
      advance.focus({ preventScroll: true });
      if (typeof advance.scrollIntoView === "function") advance.scrollIntoView({ block: "nearest" });
    }
  }, [locked, stepKey]);

  const workedSteps = problem.steps
    .map((st, i) => ({ st, i }))
    .filter(({ i }) => i !== s.stepIndex && s.stepStatus[i] === "revealed");

  const stepLabel = t("ui.practise.step-label");
  const stepOf = t("ui.practise.step-of");
  const labelOf = (index: number): string =>
    `${stepLabel} ${displayNumber(index + 1, 0)} ${stepOf} ${displayNumber(s.stepStatus.length, 0)}`;
  const position = labelOf(s.stepIndex);
  // With no tries left, every revealed step shows in one list in step order, with no separate box for the current step.
  const exhausted = s.budgetRemaining === 0 && s.answerState === "revealed";
  const allRevealed = problem.steps
    .map((st, i) => ({ st, i }))
    .filter(({ i }) => s.stepStatus[i] === "revealed");

  return (
    <section aria-labelledby={titleId} className="hh-practise">
      <h2 id={titleId}>{t("ui.phase.practise.title")}</h2>
      <BudgetDisplay t={t} remaining={s.budgetRemaining} budget={s.budget} />
      <CandleRow budget={s.budget} used={s.budget - s.budgetRemaining} />
      {assumptionFold === undefined ? (
        <>
          <h3 className="hh-subheading">{t("ui.practise.assumptions")}</h3>
          <ul>
            {problem.assumptionKeys.map((key) => (
              <li key={key}>{t(key)}</li>
            ))}
          </ul>
        </>
      ) : (
        <FoldedAssumptions t={t} keys={problem.assumptionKeys} fold={assumptionFold} />
      )}
      <h3 className="hh-subheading">{t("ui.practise.givens")}</h3>
      <ul>
        {problem.givens.map((g) => (
          <li key={g.id}>
            <span className="hh-given__label">{t(g.labelKey)}</span>{" "}
            {currencyFirst !== undefined && g.unit === currencyFirst.symbol ? (
              <span className="hh-given__unit">{g.unit}</span>
            ) : null}
            <span className="hh-given__value">{displayNumber(g.value, decimalsFor(g.id))}</span>
            {g.unit === null || (currencyFirst !== undefined && g.unit === currencyFirst.symbol) ? null : (
              <>
                {"\u00a0"}
                <span className="hh-given__unit">{g.unit}</span>
              </>
            )}
          </li>
        ))}
        {(stepGivens?.byStep[step.id] ?? []).map((g) => (
          <li key={g.id}>
            <span className="hh-given__label">{t(g.labelKey)}</span>{" "}
            {currencyFirst !== undefined && !g.hidden && g.unit === currencyFirst.symbol ? (
              <span className="hh-given__unit">{g.unit}</span>
            ) : null}
            <span className={g.hidden ? `hh-given__value ${stepGivens?.hiddenClass ?? ""}`.trim() : "hh-given__value"}>{g.text}</span>
            {g.unit === null || g.hidden || (currencyFirst !== undefined && g.unit === currencyFirst.symbol) ? null : (
              <>
                {"\u00a0"}
                <span className="hh-given__unit">{g.unit}</span>
              </>
            )}
          </li>
        ))}
      </ul>
      {exhausted ? (
        <>
          {/* The current step keeps its feedback (the hints reached). The live region announces the notice. */}
          <FeedbackPanel
            t={t}
            feedback={binding.state.feedback}
            hintLevel={s.hintLevel}
            messageId={messageId}
            step={step}
            revealed={true}
            hintHeading={hintHeading}
          />
          <div className="hh-result" aria-live="polite" aria-atomic="true">
            <p className="hh-notice">{t("ui.practise.no-tries-notice")}</p>
          </div>
          <div className="hh-worked">
            <h3 className="hh-subheading">{t("ui.practise.worked-steps")}</h3>
            <ul>
              {allRevealed.map(({ st, i }) => (
                <li key={st.id}>
                  <RevealedStepDisplay
                    t={t}
                    step={st}
                    decimals={decimalsFor(st.id)}
                    showPrompt={true}
                    currencySymbol={currencyFirst?.symbol}
                    label={labelOf(i)}
                  />
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : (
        <>
      <p className="hh-step-position">{position}</p>
      <h3 ref={promptRef} tabIndex={-1} className="hh-prompt">
        {t(step.promptKey)}
      </h3>
      <AnswerForm
        key={stepKey}
        t={t}
        units={unitOptions(problem)}
        locked={locked}
        describedBy={messageShown ? messageId : undefined}
        startUnit={currencyFirst !== undefined && step.answer.unit === currencyFirst.symbol ? currencyFirst.symbol : undefined}
        noUnitBox={currencyFirst !== undefined && step.answer.unit === null}
        onSubmit={(text, unit) => {
          binding.submit(text, unit);
        }}
      />
      <FeedbackPanel
        t={t}
        feedback={binding.state.feedback}
        hintLevel={s.hintLevel}
        messageId={messageId}
        step={step}
        revealed={s.answerState === "revealed"}
        hintHeading={hintHeading}
      />
      <div className="hh-result" aria-live="polite" aria-atomic="true">
        {s.answerState === "correct" ? (
          <p className="hh-result__correct">
            <Icon glyph={ICON_CHECK} />
            <span>{t("ui.practise.step-correct")}</span>
          </p>
        ) : s.answerState === "revealed" ? (
          <RevealedStepDisplay
            t={t}
            step={step}
            decimals={decimalsFor(step.id)}
            showPrompt={false}
            currencySymbol={currencyFirst?.symbol}
            label={position}
          />
        ) : null}
      </div>
      {workedSteps.length > 0 ? (
        <div className="hh-worked">
          <h3 className="hh-subheading">{t("ui.practise.worked-steps")}</h3>
          <ul>
            {workedSteps.map(({ st: w, i }) => (
              <li key={w.id}>
                <RevealedStepDisplay
                  t={t}
                  step={w}
                  decimals={decimalsFor(w.id)}
                  showPrompt={true}
                  currencySymbol={currencyFirst?.symbol}
                  label={labelOf(i)}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
        </>
      )}
      {locked ? (
        <Button
          ref={advanceRef}
          variant="primary"
          onClick={() => {
            void binding.advance();
          }}
        >
          {t("ui.practise.advance")}
        </Button>
      ) : null}
    </section>
  );
}

export function PractisePanel({
  engine,
  catalogues,
  lesson,
  decimalsFor,
  hintHeading,
  assumptionFold,
  stepGivens,
  currencyFirst,
}: PractisePanelProps) {
  const binding = useLessonEngine(engine);
  const t = useTranslate(engine, catalogues);
  if (binding.state.phase !== "practise") return null;
  return (
    <ActivePanel
      binding={binding}
      t={t}
      lesson={lesson}
      decimalsFor={decimalsFor}
      hintHeading={hintHeading}
      assumptionFold={assumptionFold}
      stepGivens={stepGivens}
      currencyFirst={currencyFirst}
    />
  );
}
