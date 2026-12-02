import type { ReactNode } from "react";
import { fillTemplate } from "../src/learn/templates";
import { isHiddenAnswer } from "./hidden-answer";
/** The class on the span that holds one filled number of a result sentence. */
export const SIM_FIGURE_CLASS = "trade-sim-figure";
/**
 * A result sentence built from its template parts. Each name in `figures` that has a shown value goes in its own span
 * (class SIM_FIGURE_CLASS). A value that is the hidden-answer placeholder stays plain text, as before. The text of the
 * line is the same as fillTemplate gives, so no words or placeholders are written here.
 */
export function SimResultLine({
  template,
  figures,
  t,
}: {
  readonly template: string;
  readonly figures: Readonly<Record<string, string>>;
  readonly t: (key: string) => string;
}): ReactNode {
  const parts = template.split(/(\{[a-z0-9-]+\})/g);
  return (
    <>
      {parts.map((part, index) => {
        const name = /^\{([a-z0-9-]+)\}$/.exec(part)?.[1];
        const value = name === undefined ? undefined : figures[name];
        if (value === undefined) return part === "" ? null : fillTemplate(part, figures);
        if (isHiddenAnswer(value, t)) return value;
        return (
          <span key={index} className={SIM_FIGURE_CLASS}>
            {value}
          </span>
        );
      })}
    </>
  );
}
