import type { ReactNode } from "react";
import { Button, CompletedScreen, ExplainScreen, ObserveScreen, PractisePanel, PredictScreen } from "skeleton/react";
import { LEARN_LEAVE_KEY, LEARN_START_KEY, LEARN_UNAVAILABLE_KEY } from "../src/learn/keys";
import { FinishBox } from "./finish-box";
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
  readonly t: (key: string) => string;
}

/** Start or Leave, then the shared phase screens. The screens show only after Start. */
export function LearnPanel({ session, learning, started, completed, onStart, onLeave, t }: LearnPanelProps): ReactNode {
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
          <PractisePanel engine={engine} catalogues={catalogues} lesson={lesson} decimalsFor={plan.decimalsFor} />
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
