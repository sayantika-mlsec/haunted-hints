import { useId } from "react";
import type { ReactNode } from "react";

export interface PredictionOption {
  id: string;
  label: string;
}

export function PredictionGroup(props: {
  legend: string;
  options: PredictionOption[];
  value: string | null;
  onChange: (id: string) => void;
}): ReactNode {
  const groupId = useId();
  return (
    <fieldset className="hh-physics-prediction">
      <legend>{props.legend}</legend>
      {props.options.map((option) => {
        const inputId = groupId + "-" + option.id;
        return (
          <div className="hh-physics-prediction__option" key={option.id}>
            <input
              type="radio"
              name={groupId}
              id={inputId}
              checked={props.value === option.id}
              onChange={() => props.onChange(option.id)}
            />
            <label htmlFor={inputId}>{option.label}</label>
          </div>
        );
      })}
    </fieldset>
  );
}
