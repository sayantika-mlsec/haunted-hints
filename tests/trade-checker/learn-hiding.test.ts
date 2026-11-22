import { describe, expect, it } from "vitest";
import type { Catalogues, Phase, State } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { hiddenTexts } from "../../apps/trade-checker/src/learn/hiding";
import { LEARN_STATIC_KEYS, STEP_IDS, templateKey } from "../../apps/trade-checker/src/learn/keys";
import { buildLearnPlan, type PlannedStep } from "../../apps/trade-checker/src/learn/plan";
import { ALLOWED_PLACEHOLDERS, type ReadyAnalysis } from "../../apps/trade-checker/src/learn/run-entries";
import { fakeCatalogues } from "./helpers/fake-catalogues";
import { ALL_VALID_POSITIONS, rawFromPosition } from "./helpers/trade-grid";

type Status = State["stepStatus"][number];

const PHASES: readonly Phase[] = ["predict", "observe", "explain", "practise", "completed"];
const STATUSES: readonly Status[] = ["unresolved", "solved", "revealed"];

function templates(): Catalogues {
  const placeholders: Record<string, readonly string[]> = {};
  for (const [part, names] of Object.entries(ALLOWED_PLACEHOLDERS)) {
    const dot = part.indexOf(".");
    placeholders[templateKey(part.slice(0, dot) as (typeof STEP_IDS)[number], part.slice(dot + 1))] = names;
  }
  return fakeCatalogues(LEARN_STATIC_KEYS, placeholders);
}

/** Every status list of the given length (3 ** length lists). */
function allStatusLists(length: number): Status[][] {
  let lists: Status[][] = [[]];
  for (let i = 0; i < length; i++) lists = lists.flatMap((l) => STATUSES.map((s) => [...l, s]));
  return lists;
}

function stepsFor(position: (typeof ALL_VALID_POSITIONS)[number]): readonly PlannedStep[] {
  const a = analyseTrade(rawFromPosition(position));
  if (a.kind !== "ready") throw new Error(`expected ready, got ${a.kind}`);
  return buildLearnPlan(a as ReadyAnalysis, templates()).steps;
}

describe("Property 12: hiding covers exactly the unresolved answers", () => {
  it("matches the unresolved steps for every phase and stepStatus on every position", () => {
    for (const position of ALL_VALID_POSITIONS) {
      const steps = stepsFor(position);
      expect(steps.length).toBeGreaterThan(0);
      for (const phase of PHASES) {
        // Before practise the engine's stepStatus is empty; the check also covers any list given.
        const lists = phase === "practise" || phase === "completed" ? allStatusLists(steps.length) : [[]];
        for (const stepStatus of lists) {
          const hidden = hiddenTexts(steps, { phase, stepStatus });
          let expected: string[];
          if (phase === "completed") expected = [];
          else if (phase === "practise") expected = steps.filter((_, i) => stepStatus[i] === "unresolved").map((s) => s.answerText);
          else expected = steps.map((s) => s.answerText);
          expect([...hidden].sort()).toEqual([...new Set(expected)].sort());

          // A resolved step is not hidden, unless an unresolved step shows the same text.
          if (phase === "practise") {
            steps.forEach((s, i) => {
              if (stepStatus[i] === "unresolved") return;
              const shared = steps.some((o, j) => stepStatus[j] === "unresolved" && o.answerText === s.answerText);
              if (!shared) expect(hidden.has(s.answerText)).toBe(false);
            });
          }
        }
      }
    }
  });

  it("hides nothing at completed even when a status is still unresolved", () => {
    const steps: readonly PlannedStep[] = [
      { id: "price-risk", answer: 5000, unit: "$", decimals: 2, answerText: "5,000.00" },
    ];
    expect(hiddenTexts(steps, { phase: "completed", stepStatus: ["unresolved"] }).size).toBe(0);
  });
});
