import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Button } from "skeleton/react";
import { promptKey } from "../src/learn/keys";
import type { PlannedStep } from "../src/learn/plan";

export interface FinishBoxProps {
  readonly steps: readonly PlannedStep[];
  readonly onPractiseAgain: () => void;
  readonly t: (key: string) => string;
}

/** Replaces the Completed screen of learning mode: the final answer of every step and one button. */
export function FinishBox({ steps, onPractiseAgain, t }: FinishBoxProps): ReactNode {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  return (
    <section className="trade-finish" aria-labelledby="trade-finish-title">
      <h2 id="trade-finish-title" ref={headingRef} tabIndex={-1}>
        {t("trade.learn.finished-title")}
      </h2>
      <h3>{t("trade.learn.final-answers")}</h3>
      <ul className="trade-finish-answers">
        {steps.map((step) => (
          <li key={step.id}>
            <span className="trade-finish-prompt">{t(promptKey(step.id))}</span>{" "}
            <span className="trade-finish-answer">{step.answerText}</span>
            {step.unit === null ? null : (
              <>
                {"\u00a0"}
                <span className="trade-finish-unit">{step.unit}</span>
              </>
            )}
          </li>
        ))}
      </ul>
      <Button variant="primary" onClick={onPractiseAgain}>
        {t("trade.learn.practise-again")}
      </Button>
    </section>
  );
}
