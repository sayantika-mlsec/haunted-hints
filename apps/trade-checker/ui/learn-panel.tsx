import type { ReactNode } from "react";
import { Button, CompletedScreen, ExplainScreen, ObserveScreen, PractisePanel, PredictScreen } from "skeleton/react";
import type { StepGivens } from "skeleton/react";
import { LEARN_LEAVE_KEY, LEARN_START_KEY, LEARN_UNAVAILABLE_KEY } from "../src/learn/keys";
import type { PlannedGiven } from "../src/learn/plan";
import type { Formatter } from "./display";
import { FinishBox } from "./finish-box";
import { HIDDEN_CLASS, isHiddenAnswer } from "./hidden-answer";
import type { Session } from "./session";

export interface LearnPanelProps {
  readonly session: Session;
  /** true after Start, until Leave or a rebuild */
  readonly learning: boolean;
  /** true while a learning problem is running */
  readonly started: boolean;
  /** true when the phase is completed */
  readonly completed: boolean;
  readonly onStart: () => void;
  readonly onLeave: () => void;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

/** The extra givens of every step, formatted. A given equal to an unanswered answer shows the hidden label. */
export function stepGivensOf(
  stepGivens: Readonly<Record<string, readonly PlannedGiven[] | undefined>>,
  fmt: Formatter,
  t: (key: string) => string,
): StepGivens {
  const byStep: Record<string, StepGivens["byStep"][string]> = {};
  for (const [step, list] of Object.entries(stepGivens)) {
    byStep[step] = (list ?? []).map((g) => {
      const text = fmt(g.value, g.decimals);
      return { id: g.id, labelKey: g.labelKey, text, unit: g.unit, hidden: isHiddenAnswer(text, t) };
    });
  }
  return { byStep, hiddenClass: HIDDEN_CLASS };
}

/** Start or Leave, then the shared phase screens. The screens show only after Start. */
export function LearnPanel({ session, learning, started, completed, onStart, onLeave, fmt, t }: LearnPanelProps): ReactNode {
  const { plan, engine, catalogues, lesson } = session;
  return (
    <section className="trade-learn-section" aria-labelledby="trade-learn-title">
      <h2 id="trade-learn-title">{t("trade.app.section.learn")}</h2>
      {started ? (
        <Button variant="secondary" onClick={onLeave}>
          {t(LEARN_LEAVE_KEY)}
        </Button>
      ) : learning ? null : (
        <Button variant="primary" disabled={plan === null} onClick={onStart}>
          {t(LEARN_START_KEY)}
        </Button>
      )}
      {plan === null ? <p className="trade-learn-unavailable">{t(LEARN_UNAVAILABLE_KEY)}</p> : null}
      {learning && plan !== null ? (
        <>
          <PredictScreen engine={engine} catalogues={catalogues} />
          <ObserveScreen engine={engine} catalogues={catalogues} />
          <ExplainScreen engine={engine} catalogues={catalogues} />
          <PractisePanel
            engine={engine}
            catalogues={catalogues}
            lesson={lesson}
            decimalsFor={plan.decimalsFor}
            stepGivens={stepGivensOf(plan.stepGivens, fmt, t)}
            currencyFirst={{ symbol: plan.currency }}
          />
          {completed ? (
            <FinishBox steps={plan.steps} onPractiseAgain={onStart} t={t} />
          ) : (
            <CompletedScreen engine={engine} catalogues={catalogues} />
          )}
        </>
      ) : null}
    </section>
  );
}
