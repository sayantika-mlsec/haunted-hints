import { useId, useState } from "react";
import { displayNumber } from "../index";
import type { Feedback, StepConfig } from "../types";
import { Button } from "./button";
import { HintGhost } from "./hint-ghost";
import { ICON_CHECK, Icon } from "./icon";

export type Translate = (key: string) => string;

// One text node: label, remaining, "of", budget. Class marks the empty budget
// so the state is not shown by hue alone.
export function BudgetDisplay({
  t,
  remaining,
  budget,
}: {
  t: Translate;
  remaining: number;
  budget: number;
}) {
  const label = t("ui.budget.label");
  const of = t("ui.budget.of");
  const text = `${label} ${displayNumber(remaining, 0)} ${of} ${displayNumber(budget, 0)}`;
  const className = remaining === 0 ? "hh-budget hh-budget--empty" : "hh-budget";
  return <p className={className}>{text}</p>;
}

// Always rendered, so the live region exists before any content arrives.
// Each part is its own element. Only keys are read from feedback.
export function FeedbackPanel({
  t,
  feedback,
  hintLevel,
  messageId,
  step,
  revealed,
  hintHeading,
}: {
  t: Translate;
  feedback: Feedback | null;
  hintLevel: number;
  messageId: string;
  step: StepConfig;
  revealed: boolean;
  hintHeading?: string | null;
}) {
  const levelLabel = t("ui.feedback.hint-level-label");
  // Hints already seen, read from the step config. While a hint is current,
  // levels 1 to N-1 are earlier. After a reveal, levels 1 to N are all earlier.
  const hintKeys = [step.hint1Key, step.hint2Key, step.hint3Key];
  const current = feedback?.hintKey ? hintLevel : 0;
  const earlierCount = revealed ? hintLevel : current > 0 ? current - 1 : 0;
  const earlierKeys = hintKeys.slice(0, Math.min(Math.max(earlierCount, 0), 3));
  return (
    <div className="hh-feedback" aria-live="polite" aria-atomic="true">
      {feedback?.messageKey ? (
        <p id={messageId} className="hh-feedback__part hh-feedback__message">
          <span className="hh-feedback__label">{t("ui.feedback.message-label")}</span>{" "}
          <span className="hh-feedback__text">{t(feedback.messageKey)}</span>
        </p>
      ) : null}
      {earlierKeys.length > 0 ? (
        <div className="hh-feedback__earlier">
          {earlierKeys.map((key, i) => (
            <p key={key} className="hh-feedback__earlier-hint">
              <HintGhost hintLevel={i + 1} />
              <span className="hh-feedback__earlier-level">{`${levelLabel} ${displayNumber(i + 1, 0)}`}</span>{" "}
              <span className="hh-feedback__earlier-label">{t("ui.feedback.hint-label")}</span>{" "}
              <span className="hh-feedback__earlier-text">{t(key)}</span>
            </p>
          ))}
        </div>
      ) : null}
      {feedback?.hintKey ? (
        <p className="hh-feedback__part hh-feedback__hint">
          <HintGhost hintLevel={hintLevel} />
          {hintHeading ? <span className="hh-feedback__heading">{hintHeading}</span> : null}
          <span className="hh-feedback__level">{`${levelLabel} ${displayNumber(hintLevel, 0)}`}</span>{" "}
          <span className="hh-feedback__label">{t("ui.feedback.hint-label")}</span>{" "}
          <span className="hh-feedback__text">{t(feedback.hintKey)}</span>
        </p>
      ) : null}
      {feedback?.misconception ? (
        <div className="hh-feedback__part hh-feedback__misconception">
          <p>
            <span className="hh-feedback__label">{t("ui.feedback.misconception-label")}</span>{" "}
            <span className="hh-feedback__name">{t(feedback.misconception.nameKey)}</span>
          </p>
          <p className="hh-feedback__reason">{t(feedback.misconception.reasonKey)}</p>
        </div>
      ) : null}
    </div>
  );
}

// The symbol before the digits, after the minus sign when the text has one.
function withSymbolFirst(symbol: string, text: string): string {
  const first = text.charAt(0);
  return first === "-" || first === "\u2212" ? first + symbol + text.slice(1) : symbol + text;
}
// A revealed Step: optional prompt, then marker, solution and answer, each in
// its own element. It takes the Step only, never the reveal reason.
export function RevealedStepDisplay({
  t,
  step,
  decimals,
  showPrompt,
  currencySymbol,
  label,
}: {
  t: Translate;
  step: StepConfig;
  decimals: number;
  showPrompt: boolean;
  // Optional. The step position text, for example "Step 3 / 3". Shown first in the box. Off when absent.
  label?: string;
  // Optional. Off when absent, and the markup is then the same as without this prop.
  // When it equals the answer unit, the symbol shows first, after any minus sign, and no unit follows.
  currencySymbol?: string;
}) {
  const unit = step.answer.unit;
  const symbolFirst = currencySymbol !== undefined && unit === currencySymbol;
  const shown = displayNumber(step.answer.value, decimals);
  return (
    <div className="hh-revealed">
      {label === undefined ? null : <p className="hh-revealed__step">{label}</p>}
      {showPrompt ? <p className="hh-revealed__prompt">{t(step.promptKey)}</p> : null}
      <p className="hh-revealed__marker">
        <Icon glyph={ICON_CHECK} />
        <span className="hh-revealed__label">{t("ui.practise.step-revealed")}</span>
      </p>
      <p className="hh-revealed__solution">{t(step.solutionKey)}</p>
      <p className="hh-revealed__answer">
        <span className="hh-revealed__answer-label">{t("ui.practise.answer-is")}</span>{" "}
        <span className="hh-revealed__answer-value">{symbolFirst ? withSymbolFirst(unit, shown) : shown}</span>
        {unit === null || symbolFirst ? null : (
          <>
            {" "}
            <span className="hh-revealed__answer-unit">{unit}</span>
          </>
        )}
      </p>
    </div>
  );
}

// Text and unit are plain state. The parent mounts this with a key per Step,
// so a new Step clears both. The text is passed on exactly as typed.
export function AnswerForm({
  t,
  units,
  locked,
  describedBy,
  onSubmit,
  startUnit,
  noUnitBox,
}: {
  t: Translate;
  units: string[];
  locked: boolean;
  describedBy?: string;
  onSubmit: (text: string, unit: string | null) => void;
  // Optional. The unit the box starts on, on every try. Absent: the box starts empty.
  startUnit?: string;
  // Optional. When true the unit box is not shown and the submitted unit is null.
  noUnitBox?: boolean;
}) {
  const [text, setText] = useState("");
  const [unit, setUnit] = useState(startUnit ?? "");
  const inputId = useId();
  const unitId = useId();
  return (
    <form
      className="hh-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(text, noUnitBox === true || unit === "" ? null : unit);
        if (startUnit !== undefined) setUnit(startUnit);
      }}
    >
      <div className="hh-field">
        <label htmlFor={inputId}>{t("ui.practise.answer-label")}</label>
        <input
          id={inputId}
          className="hh-input"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={text}
          aria-describedby={describedBy}
          disabled={locked}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      {noUnitBox === true ? null : (
        <div className="hh-field">
          <label htmlFor={unitId}>{t("ui.practise.unit-label")}</label>
          <select
            id={unitId}
            className="hh-select"
            value={unit}
            disabled={locked}
            onChange={(e) => setUnit(e.target.value)}
          >
            <option value="">{t("ui.practise.unit-placeholder")}</option>
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      )}
      <Button type="submit" variant="primary" disabled={locked}>
        {t("ui.practise.submit")}
      </Button>
    </form>
  );
}