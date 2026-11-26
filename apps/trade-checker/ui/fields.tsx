import { useId } from "react";
import type { ReactNode } from "react";

interface FieldFrameProps {
  readonly label: string;
  readonly error: string | null;
  /** Optional help text under the control, linked by aria-describedby. */
  readonly hint?: string | null;
  readonly children: (ids: { inputId: string; invalid: boolean; describedBy: string | undefined }) => ReactNode;
}

/** A visible label, the control, and the error and hint text linked by aria-describedby. */
function FieldFrame({ label, error, hint: hintText = null, children }: FieldFrameProps): ReactNode {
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
      ) : null}
      {hint === null ? null : (
        <p id={hintId} className="trade-field-hint">
          {hint}
        </p>
      )}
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
}

/** A text box for a number. Text, not type="number", so Bengali digits can be typed. */
export function NumberField({ label, value, error, onChange, disabled, hint }: NumberFieldProps): ReactNode {
  return (
    <FieldFrame label={label} error={error} hint={hint}>
      {({ inputId, invalid, describedBy }) => (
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
      )}
    </FieldFrame>
  );
}

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export interface SelectFieldProps {
  readonly label: string;
  readonly value: string;
  readonly options: readonly SelectOption[];
  readonly error: string | null;
  readonly onChange: (value: string) => void;
}

export function SelectField({ label, value, options, error, onChange }: SelectFieldProps): ReactNode {
  return (
    <FieldFrame label={label} error={error}>
      {({ inputId, invalid, describedBy }) => (
        <select
          id={inputId}
          value={value}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => {
            onChange(event.target.value);
          }}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FieldFrame>
  );
}
