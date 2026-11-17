import type { LessonId } from "../start-hash";
import type { ExploreValues } from "./compute";
import type { ExpectRelation, ExploreData } from "./types";

const TOLERANCE = 1e-12;

function matches(expectation: ExpectRelation, before: number, after: number): boolean {
  if (expectation.kind === "ratio") {
    return Math.abs(after / before - expectation.value) <= TOLERANCE * Math.abs(expectation.value);
  }
  const tolerance = TOLERANCE * Math.abs(before);
  switch (expectation.relation) {
    case "same":
      return Math.abs(after - before) <= tolerance;
    case "less":
      return after < before - tolerance;
    case "greater":
      return after > before + tolerance;
  }
}

/**
 * The id of the one prediction option that matches the before and after values
 * of the summary output. Throws when the number of matching options is not 1.
 */
export function selectOutcome(slot: LessonId, data: ExploreData, values: ExploreValues): string {
  const summary = values[data.summaryOutputId];
  if (summary === undefined) {
    throw new Error(`selectOutcome: slot ${slot} has no value for ${data.summaryOutputId}`);
  }
  const matching = data.options.filter((option) => matches(option.expect, summary.before, summary.after));
  if (matching.length !== 1) {
    throw new Error(`selectOutcome: slot ${slot} has ${matching.length} matching options, expected 1`);
  }
  return matching[0].id;
}
