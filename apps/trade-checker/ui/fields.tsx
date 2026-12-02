import { useId } from "react";
import type { ReactNode } from "react";

interface FieldFrameProps {
  readonly label: string;
  readonly error: string | null;
  /** Optional help text under the control, linked by aria-describedby. */
  readonly hint?: string | null;
  /** Reserves one line for the error text, so the rows below do not move when an error appears. */
  readonly reserveError?: boolean;
  /** Optional calm note line under the control. */
  readonly note?: string | null;
  readonly children: (ids: { inputId: string; invalid: boolean; describedBy: string | undefined }) => ReactNode;
}

/** A visible label, the control, and the error and hint text linked by aria-describedby. */
function FieldFrame({ label, error, hint: hintText = null, reserveError = false, note = null, children }: FieldFrameProps): ReactNode {
  const inputId = useId();
  const errorId = inputId + "-error";
  const hintId = inputId + "-hint";
  const invalid = error !== null;
  // An error replaces the hint, so the description is one id at most.
  const hint = invalid ? null : hintText;
  const ids = [invalid ? errorId : null, hint === null ? null : hintId].filter((id) => id !== null);
  return (
    <div className="trade-field">
      <label htmlFor={inputId}>{label}</label>
      {children({ inputId, invalid, describedBy: ids.length === 0 ? undefined : ids.join(" ") })}
      {invalid ? (
        <p id={errorId} className="trade-field-error">
          {error}
        </p>
      ) : reserveError ? (
        <p className="trade-field-error-space" aria-hidden="true" />
      ) : null}
      {hint === null ? null : (
        <p id={hintId} className="trade-field-hint">
          {hint}
        </p>
      )}
      {note === null ? null : <p className="trade-field-note">{note}</p>}
    </div>
  );
}

export interface NumberFieldProps {
  readonly label: string;
  readonly value: string;
  readonly error: string | null;
  readonly onChange: (text: string) => void;
  readonly disabled?: boolean;
  readonly hint?: string | null;
  /** True to keep one line of height free for the error text. */
  readonly reserveError?: boolean;
  /** Calm note line under the box. */
  readonly note?: string | null;
  /** Currency symbol shown inside the box before the typed text. Decoration only (aria-hidden). */
  readonly symbol?: string;
}

/** A text box for a number. Text, not type="number", so Bengali digits can be typed. */
export function NumberField({
  label,
  value,
  error,
  onChange,
  disabled,
  hint,
  reserveError,
  note,
  symbol,
}: NumberFieldProps): ReactNode {
  return (
    <FieldFrame label={label} error={error} hint={hint} reserveError={reserveError} note={note}>
      {({ inputId, invalid, describedBy }) => {
        const input = (
          <input
            id={inputId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            value={value}
            disabled={disabled}
            aria-invalid={invalid ? true : undefined}
            aria-describedby={describedBy}
            onChange={(event) => {
              onChange(event.target.value);
            }}
          />
        );
        if (symbol === undefined) return input;
        return (
          <span className="trade-field-box">
            <span className="trade-field-symbol" aria-hidden="true">
              {symbol}
            </span>
            {input}
          </span>
        );
      }}
    </FieldFrame>
  );
}
