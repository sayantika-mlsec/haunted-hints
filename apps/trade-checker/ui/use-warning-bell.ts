import { useCallback, useRef } from "react";
import type { Dispatch } from "react";
import { playWarning } from "skeleton/tones";
import { analyseTrade } from "../src/analyse";
import type { Analysis } from "../src/analyse";
import { isStopTooTight } from "../src/stop-too-tight";
import type { WarningId } from "../src/trade-types";
import { formReducer } from "./form-state";
import type { FormAction, FormState } from "./form-state";
import { toRaw } from "./read-field";
import { shownWarnings } from "./verdict-card";

/** The ids of the warnings the page shows as fired, or null when the analysis is not ready. */
export function firedIds(analysis: Analysis): ReadonlySet<WarningId> | null {
  if (analysis.kind !== "ready") return null;
  const tight = isStopTooTight(analysis.position.atStop.roundTripTotal, analysis.position.priceRisk);
  return new Set(shownWarnings(analysis.warnings, tight).fired.map((warning) => warning.id));
}

/** True when at least one id of `next` is not in `last`. */
export function hasNewlyFired(last: ReadonlySet<WarningId>, next: ReadonlySet<WarningId>): boolean {
  for (const id of next) if (!last.has(id)) return true;
  return false;
}

const INPUT_ACTIONS: ReadonlySet<FormAction["type"]> = new Set<FormAction["type"]>([
  "edit",
  "edit-threshold",
  "edit-setting",
  "move-slider",
]);

/**
 * Returns a dispatch that rings the warning bell once when an input action makes a warning go from
 * not fired to fired. The decision is made here, in the input path, never in the reducer or an effect.
 * It compares the shown fired ids of the next form with those of the last ready analysis. An invalid or
 * zero-shares form plays nothing and keeps the last ready set. Reset sets the set without sound.
 * The arguments give the starting point only: the loaded example.
 */
export function useWarningBell(
  initialForm: FormState,
  initialAnalysis: Analysis,
  dispatch: Dispatch<FormAction>,
): Dispatch<FormAction> {
  const formRef = useRef<FormState>(initialForm);
  const lastRef = useRef<ReadonlySet<WarningId>>(firedIds(initialAnalysis) ?? new Set<WarningId>());
  return useCallback(
    (action: FormAction) => {
      const next = formReducer(formRef.current, action);
      formRef.current = next;
      if (action.type === "reset") {
        lastRef.current = firedIds(analyseTrade(toRaw(next))) ?? new Set<WarningId>();
      } else if (INPUT_ACTIONS.has(action.type)) {
        const ids = firedIds(analyseTrade(toRaw(next)));
        if (ids !== null) {
          if (hasNewlyFired(lastRef.current, ids)) playWarning();
          lastRef.current = ids;
        }
      }
      dispatch(action);
    },
    [dispatch],
  );
}
