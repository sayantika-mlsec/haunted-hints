import { createLessonEngine, mergeCatalogues, sharedCatalogues } from "skeleton";
import type {
  Catalogue,
  Catalogues,
  Command,
  Language,
  LessonConfig,
  LessonEngine,
  State,
} from "skeleton";
import { makeLesson, makeSteps, testCatalogues } from "./arithmetic";

// Fixtures for the shared UI tests. Neutral arithmetic content only.
// Every key in the arithmetic catalogue maps to "English text for <key>", so each
// Step already has a distinct prompt text ("... fx.sN.prompt") and a distinct
// solution text ("... fx.sN.solution"). Tests can find each by that text.

function withoutEngineKeys(catalogue: Catalogue): Catalogue {
  const out: Catalogue = {};
  for (const key of Object.keys(catalogue)) {
    if (!key.startsWith("engine.")) out[key] = catalogue[key] as Catalogue[string];
  }
  return out;
}

// Lesson texts without the engine.* keys, merged with the shared catalogues
// (which own the engine.* and ui.* keys). A collision is a fixture fault.
export function uiCatalogues(lesson: LessonConfig): Catalogues {
  const base = testCatalogues(lesson);
  const lessonOnly: Catalogues = {
    en: withoutEngineKeys(base.en),
    bn: withoutEngineKeys(base.bn),
  };
  const merged = mergeCatalogues([lessonOnly, sharedCatalogues]);
  if (!merged.ok) {
    const keys = merged.errors.map((e) => `${e.language}:${e.key}`).join(", ");
    throw new Error(`key-collision in ui fixture catalogues: ${keys}`);
  }
  return merged.catalogues;
}

export interface UiEngine {
  engine: LessonEngine;
  lesson: LessonConfig;
  catalogues: Catalogues;
}

export function makeUiEngine(
  opts: { budget?: number; language?: Language; lesson?: LessonConfig } = {},
): UiEngine {
  const lesson = opts.lesson ?? makeLesson({ budget: opts.budget });
  const catalogues = uiCatalogues(lesson);
  const created = createLessonEngine(lesson, catalogues, opts.language ?? "en");
  if (!created.ok) throw new Error(`ui fixture engine failed to create: ${created.code}`);
  return { engine: created.engine, lesson, catalogues };
}

// predict -> observe -> explain -> practise.
export function toPractise(engine: LessonEngine): void {
  engine.nextPhase();
  engine.nextPhase();
  engine.nextPhase();
}

// Hand-worked: g1 and s1 show 2 decimals (5 -> "5.00", 7777.25 -> "7777.25"),
// every other id shows 0 decimals (12 -> "12", 40 -> "40").
export function decimalsFor(id: string): number {
  return id === "s1" || id === "g1" ? 2 : 0;
}

// Commands for one state. The correct answer and unit depend on the current Step,
// so this is a function of the state. Outside Practise there is no Step, so only
// the always-available commands apply.
// Hand-worked, Step s1 (answer 7777.25 kg, absolute tolerance 0.5):
//   correct "7777.25"/"kg", wrong value "8777.25"/"kg" (1000 away, outside 0.5),
//   wrong unit "7777.25"/"m", rejected "" (empty-input), advance, setLanguage en and bn.
export function uiAlphabet(state: State, lesson: LessonConfig): Command[] {
  const common: Command[] = [
    { type: "advance" },
    { type: "setLanguage", language: "en" },
    { type: "setLanguage", language: "bn" },
  ];
  const problem = lesson.problems.find((p) => p.id === state.problemId);
  const step = problem?.steps.find((s) => s.id === state.stepId);
  if (step === undefined) {
    return [{ type: "submit", text: "", unit: null }, ...common];
  }
  const { value, unit } = step.answer;
  const wrongUnit = unit === "m" ? "kg" : "m";
  return [
    { type: "submit", text: String(value), unit },
    { type: "submit", text: String(value + 1000), unit },
    { type: "submit", text: String(value), unit: wrongUnit },
    { type: "submit", text: "", unit },
    ...common,
  ];
}

// Step answer units: s1 "\u03A9", s2 "m", s3 "kg". Given_Value units: g1 "A", g2 "m".
// First-appearance order: Ω, m, kg, A. Sorted order (default sort, UTF-16):
// A (0x41), kg (0x6B 0x67), m (0x6D), Ω (0x3A9) -> A, kg, m, Ω. The two differ.
export function makeUnitLesson(): LessonConfig {
  const [s1, s2, s3] = makeSteps();
  if (s1 === undefined || s2 === undefined || s3 === undefined) {
    throw new Error("fixture steps missing");
  }
  const lesson = makeLesson({
    steps: [
      { ...s1, answer: { value: s1.answer.value, unit: "\u03A9" } },
      { ...s2, answer: { value: s2.answer.value, unit: "m" } },
      { ...s3, answer: { value: s3.answer.value, unit: "kg" } },
    ],
  });
  const problem = lesson.problems[0];
  if (problem === undefined) throw new Error("fixture problem missing");
  problem.givens = [
    { id: "g1", labelKey: "fx.p1.g1.label", value: 5, unit: "A" },
    { id: "g2", labelKey: "fx.p1.g2.label", value: 3, unit: "m" },
  ];
  return lesson;
}

// Unit-sequence problems for Property 3 (unit options).
export const UNIT_ALPHABET: readonly (string | null)[] = ["kg", "m", "s", "\u03A9", null];

// Every sequence of units over the alphabet with length min..max, in a fixed order.
export function unitSequences(min: number, max: number): (string | null)[][] {
  let level: (string | null)[][] = [[]];
  const out: (string | null)[][] = min === 0 ? [[]] : [];
  for (let length = 1; length <= max; length++) {
    level = level.flatMap((seq) => UNIT_ALPHABET.map((u) => [...seq, u]));
    if (length >= min) out.push(...level);
  }
  return out;
}

// A Problem whose Step answers and Given_Values carry exactly the given units.
// Step ids are s1..sN and Given ids g1..gM; every key is "fx.<id>...".
export function makeUnitSequenceLesson(
  answerUnits: readonly (string | null)[],
  givenUnits: readonly (string | null)[],
  opts: { reversed?: boolean } = {},
): LessonConfig {
  const base = makeSteps()[0];
  if (base === undefined) throw new Error("fixture step missing");
  const steps = answerUnits.map((unit, i) => ({
    ...base,
    id: `s${i + 1}`,
    promptKey: `fx.s${i + 1}.prompt`,
    hint1Key: `fx.s${i + 1}.hint1`,
    hint2Key: `fx.s${i + 1}.hint2`,
    hint3Key: `fx.s${i + 1}.hint3`,
    solutionKey: `fx.s${i + 1}.solution`,
    misconceptions: [],
    answer: { value: base.answer.value, unit },
  }));
  const givens = givenUnits.map((unit, i) => ({
    id: `g${i + 1}`,
    labelKey: `fx.p1.g${i + 1}.label`,
    value: i + 1,
    unit,
  }));
  if (opts.reversed === true) {
    steps.reverse();
    givens.reverse();
  }
  return makeLesson({
    problems: [
      {
        id: "p1",
        problemType: "arithmetic",
        givens,
        assumptionKeys: ["fx.p1.assumption"],
        budget: 5,
        steps,
      },
    ],
  });
}
