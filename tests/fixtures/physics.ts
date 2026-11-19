// ---------------------------------------------------------------------------
// Grid fixtures for the physics tests. Every parameter is required, with no
// default value and no optional marker.
// ---------------------------------------------------------------------------

import { mergeCatalogues, sharedCatalogues } from "skeleton";
import type { PhysicsContent } from "../../apps/physics/src/content-types";
import { exploreKeys } from "../../apps/physics/src/explore/read-data";
import type { Catalogues, Command, GivenValue, LessonConfig, ProblemConfig, State, StepConfig } from "skeleton";
import type { DecimalsFor } from "skeleton/react";
import type { CircuitTable } from "../../apps/physics/src/practise/practise-circuit-model";
import { uiCatalogues } from "./ui";
import { KEYS } from "../../apps/physics/src/keys";
import type { LessonId } from "../../apps/physics/src/start-hash";
import type { ExploreData } from "../../apps/physics/src/explore/types";

/** Fixed values used to enumerate inputs: ohm, volt and watt scale numbers. */
export const GRID: readonly number[] = [0.5, 1, 2, 3.3, 10, 47, 220, 1000];

/**
 * Every list of `values` with a length from `minLength` to `maxLength`
 * (inclusive), shorter lists first. Values may repeat within a list.
 */
export function lists<T>(minLength: number, maxLength: number, values: readonly T[]): T[][] {
  const out: T[][] = [];
  let level: T[][] = [[]];
  for (let length = 1; length <= maxLength; length++) {
    const next: T[][] = [];
    for (const prefix of level) {
      for (const value of values) next.push([...prefix, value]);
    }
    level = next;
    if (length >= minLength) out.push(...level);
  }
  if (minLength <= 0) out.unshift([]);
  return out;
}

/** Every ordering of the items in `list`, in a fixed order. */
export function permutations<T>(list: readonly T[]): T[][] {
  if (list.length <= 1) return [[...list]];
  const out: T[][] = [];
  list.forEach((item, index) => {
    const rest = [...list.slice(0, index), ...list.slice(index + 1)];
    for (const tail of permutations(rest)) out.push([item, ...tail]);
  });
  return out;
}

/**
 * `count` strings of 1 to 8 characters from `alphabet`, produced by a small
 * seeded generator (mulberry32). The same arguments always give the same list.
 */
export function seededStrings(seed: number, count: number, alphabet: string): string[] {
  let state = seed >>> 0;
  const nextUnit = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: string[] = [];
  for (let n = 0; n < count; n++) {
    const length = 1 + Math.floor(nextUnit() * 8);
    let text = "";
    for (let c = 0; c < length; c++) text += alphabet[Math.floor(nextUnit() * alphabet.length)] ?? "";
    out.push(text);
  }
  return out;
}

/**
 * Valid explore data for one slot. Lesson 1: 6 V and 3 Ω, four ratio options.
 * Lesson 2: 6 V and two 6 Ω bulbs, three compare options. Each call returns a fresh object.
 */
export function makeExploreFixture(slot: LessonId): ExploreData {
  const OMEGA = "\u03A9";
  if (slot === "l1") {
    return {
      quantities: [
        { id: "l1-q-voltage", value: 6, unit: "V" },
        { id: "l1-q-resistance", value: 3, unit: OMEGA },
      ],
      options: [
        { id: "l1-opt-1", labelKey: "fixture.explore.l1.option.1", expect: { kind: "ratio", value: 0.5 } },
        { id: "l1-opt-2", labelKey: "fixture.explore.l1.option.2", expect: { kind: "ratio", value: 1 } },
        { id: "l1-opt-3", labelKey: "fixture.explore.l1.option.3", expect: { kind: "ratio", value: 2 } },
        { id: "l1-opt-4", labelKey: "fixture.explore.l1.option.4", expect: { kind: "ratio", value: 4 } },
      ],
      legendKey: "fixture.explore.l1.legend",
      actionKey: "fixture.explore.l1.action",
      outputs: [
        { id: "l1-out-voltage", labelKey: "fixture.explore.l1.output.voltage", unit: "V" },
        { id: "l1-out-current", labelKey: "fixture.explore.l1.output.current", unit: "A" },
      ],
      summaryOutputId: "l1-out-current",
      circuits: {
        before: {
          arrangement: "single",
          bulbs: [{ quantityId: "l1-q-resistance", brightness: "normal" }],
          ammeterOutputId: "l1-out-current",
          batteryOutputId: "l1-out-voltage",
        },
        after: {
          arrangement: "single",
          bulbs: [{ quantityId: "l1-q-resistance", brightness: "bright" }],
          ammeterOutputId: "l1-out-current",
          batteryOutputId: "l1-out-voltage",
        },
      },
    };
  }
  return {
    quantities: [
      { id: "l2-q-voltage", value: 6, unit: "V" },
      { id: "l2-q-bulb-1", value: 6, unit: OMEGA },
      { id: "l2-q-bulb-2", value: 6, unit: OMEGA },
    ],
    options: [
      { id: "l2-opt-1", labelKey: "fixture.explore.l2.option.1", expect: { kind: "compare", relation: "less" } },
      { id: "l2-opt-2", labelKey: "fixture.explore.l2.option.2", expect: { kind: "compare", relation: "same" } },
      { id: "l2-opt-3", labelKey: "fixture.explore.l2.option.3", expect: { kind: "compare", relation: "greater" } },
    ],
    legendKey: "fixture.explore.l2.legend",
    actionKey: "fixture.explore.l2.action",
    outputs: [
      { id: "l2-out-bulb-voltage", labelKey: "fixture.explore.l2.output.bulb-voltage", unit: "V" },
      { id: "l2-out-bulb-current", labelKey: "fixture.explore.l2.output.bulb-current", unit: "A" },
      { id: "l2-out-bulb-power", labelKey: "fixture.explore.l2.output.bulb-power", unit: "W" },
      { id: "l2-out-total-current", labelKey: "fixture.explore.l2.output.total-current", unit: "A" },
    ],
    summaryOutputId: "l2-out-bulb-power",
    circuits: {
      before: {
        arrangement: "single",
        bulbs: [{ quantityId: "l2-q-bulb-1", brightness: "normal" }],
        ammeterOutputId: null,
        batteryOutputId: "l2-out-bulb-voltage",
      },
      after: {
        arrangement: "parallel",
        bulbs: [
          { quantityId: "l2-q-bulb-1", brightness: "normal" },
          { quantityId: "l2-q-bulb-2", brightness: "normal" },
        ],
        ammeterOutputId: null,
        batteryOutputId: "l2-out-bulb-voltage",
      },
    },
  };
}

/** Every string leaf of `KEYS`, the three ordinals included, in declaration order. */
export function collectStructuralKeys(): string[] {
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === "string") out.push(node);
    else if (Array.isArray(node)) node.forEach(walk);
    else if (node !== null && typeof node === "object") Object.values(node).forEach(walk);
  };
  walk(KEYS);
  return out;
}

/** Test text for a key: the key in square brackets. */
export function markerT(key: string): string {
  return "[" + key + "]";
}

/** A two-language catalogue with a marker text for each key. Bengali entries are `needs-review`. */
export function physicsKeyCatalogue(keys: readonly string[]): Catalogues {
  const en: Catalogues["en"] = {};
  const bn: Catalogues["bn"] = {};
  for (const key of keys) {
    en[key] = markerT(key);
    bn[key] = { text: "(bn) " + markerT(key), review: "needs-review" };
  }
  return { en, bn };
}

// ---------------------------------------------------------------------------
// Practise circuit fixtures. Test values only.
// ---------------------------------------------------------------------------

export interface FixtureCircuitCase {
  lesson: LessonConfig;
  table: CircuitTable;
  decimalsFor: DecimalsFor;
  catalogues: Catalogues;
}

function fixtureStep(id: string, value: number, unit: string): StepConfig {
  return {
    id,
    promptKey: `fixture.${id}.prompt`,
    answer: { value, unit },
    tolerance: { kind: "absolute", value: 0.01 },
    hint1Key: `fixture.${id}.hint1`,
    hint2Key: `fixture.${id}.hint2`,
    hint3Key: `fixture.${id}.hint3`,
    misconceptions: [],
    solutionKey: `fixture.${id}.solution`,
  };
}

function fixtureProblem(id: string, givens: GivenValue[], steps: StepConfig[]): ProblemConfig {
  return {
    id,
    problemType: "fixture",
    givens,
    assumptionKeys: [`fixture.${id}.assumption`],
    budget: 3,
    steps,
  };
}

function fixtureGiven(id: string, value: number, unit: string | null): GivenValue {
  return { id, labelKey: `fixture.${id}.label`, value, unit };
}

/**
 * A fixture lesson with three Problems: `fx-single` (one unknown bulb),
 * `fx-series` (two given bulbs: 4 Ω and 6 Ω) and `fx-parallel` (two given bulbs:
 * a power of 60 W shown with 1 decimal, and 3 Ω). The decimals table is
 * `fx-parallel-p1` 1, every other id 0.
 */
export function makeFixtureCircuitCase(): FixtureCircuitCase {
  const OMEGA = "\u03A9";
  const lesson: LessonConfig = {
    id: "fixture-circuit-lesson",
    predict: { keys: ["fixture.predict.1"] },
    observe: { keys: ["fixture.observe.1"] },
    explain: { keys: ["fixture.explain.1"] },
    problems: [
      fixtureProblem(
        "fx-single",
        [fixtureGiven("fx-single-v", 6, "V"), fixtureGiven("fx-single-i", 2, "A")],
        [fixtureStep("fx-single-s1", 3, OMEGA)],
      ),
      fixtureProblem(
        "fx-series",
        [
          fixtureGiven("fx-series-r1", 4, OMEGA),
          fixtureGiven("fx-series-r2", 6, OMEGA),
          fixtureGiven("fx-series-v", 12, "V"),
        ],
        [fixtureStep("fx-series-s1", 10, OMEGA), fixtureStep("fx-series-s2", 0.6, "A")],
      ),
      fixtureProblem(
        "fx-parallel",
        [fixtureGiven("fx-parallel-p1", 60, "W"), fixtureGiven("fx-parallel-r2", 3, OMEGA)],
        [fixtureStep("fx-parallel-s1", 2, "A")],
      ),
    ],
  };
  const table: CircuitTable = {
    "fx-single": {
      arrangement: "single",
      bulbs: [{ kind: "unknown" }],
      batteryGivenByStep: { "fx-single-s1": null },
    },
    "fx-series": {
      arrangement: "series",
      bulbs: [
        { kind: "given", givenId: "fx-series-r1" },
        { kind: "given", givenId: "fx-series-r2" },
      ],
      batteryGivenByStep: { "fx-series-s1": "fx-series-v", "fx-series-s2": "fx-series-v" },
    },
    "fx-parallel": {
      arrangement: "parallel",
      bulbs: [
        { kind: "given", givenId: "fx-parallel-p1" },
        { kind: "given", givenId: "fx-parallel-r2" },
      ],
      batteryGivenByStep: { "fx-parallel-s1": null },
    },
  };
  const decimalsTable: Readonly<Record<string, number>> = { "fx-parallel-p1": 1 };
  const decimalsFor: DecimalsFor = (id) => decimalsTable[id] ?? 0;
  const merged = mergeCatalogues([
    uiCatalogues(lesson),
    physicsKeyCatalogue(collectStructuralKeys()),
  ]);
  if (!merged.ok) throw new Error("key collision in the circuit fixture catalogues");
  return { lesson, table, decimalsFor, catalogues: merged.catalogues };
}

// ---------------------------------------------------------------------------
// App fixtures. Test values and marker text only.
// ---------------------------------------------------------------------------

/** Every catalogue key a Lesson_Config names (engine message keys excluded), without repeats. */
export function collectLessonKeys(lesson: LessonConfig): string[] {
  const keys = new Set<string>();
  for (const phase of [lesson.predict, lesson.observe, lesson.explain]) {
    phase.keys.forEach((k) => keys.add(k));
  }
  for (const p of lesson.problems) {
    p.assumptionKeys.forEach((k) => keys.add(k));
    p.givens.forEach((g) => keys.add(g.labelKey));
    for (const s of p.steps) {
      keys.add(s.promptKey);
      keys.add(s.hint1Key);
      keys.add(s.hint2Key);
      keys.add(s.hint3Key);
      keys.add(s.solutionKey);
      for (const m of s.misconceptions) {
        keys.add(m.nameKey);
        keys.add(m.reasonKey);
      }
    }
  }
  return [...keys];
}

/**
 * Two fixture Lessons (`l1` with two Problems, `l2` with three), their merged
 * catalogues, the circuit table and a decimals function that returns 0.
 * Hand-worked answers: 4 Ω + 6 Ω in series is 10 Ω; 6 Ω and 3 Ω in parallel is
 * 6 × 3 ÷ (6 + 3) = 2 Ω; 6 V across 3 Ω is 6 ÷ 3 = 2 A.
 */
export function makeFixtureContent(): PhysicsContent {
  const OMEGA = "\u03A9";
  const singleProblem = (id: string): ProblemConfig =>
    fixtureProblem(id, [fixtureGiven(`${id}-g1`, 6, "V")], [fixtureStep(`${id}-s1`, 2, "A")]);
  const seriesProblem = (id: string): ProblemConfig =>
    fixtureProblem(
      id,
      [fixtureGiven(`${id}-g1`, 4, OMEGA), fixtureGiven(`${id}-g2`, 6, OMEGA)],
      [fixtureStep(`${id}-s1`, 10, OMEGA)],
    );
  const parallelProblem = (id: string): ProblemConfig =>
    fixtureProblem(
      id,
      [fixtureGiven(`${id}-g1`, 6, OMEGA), fixtureGiven(`${id}-g2`, 3, OMEGA)],
      [fixtureStep(`${id}-s1`, 2, OMEGA)],
    );
  const lesson1: LessonConfig = {
    id: "l1",
    predict: { keys: ["fixture.l1.predict.1"], data: makeExploreFixture("l1") },
    observe: { keys: ["fixture.l1.observe.1"], data: makeExploreFixture("l1") },
    explain: { keys: ["fixture.l1.explain.1"] },
    problems: [singleProblem("fx1-single"), seriesProblem("fx1-series")],
  };
  const lesson2: LessonConfig = {
    id: "l2",
    predict: { keys: ["fixture.l2.predict.1"], data: makeExploreFixture("l2") },
    observe: { keys: ["fixture.l2.observe.1"], data: makeExploreFixture("l2") },
    explain: { keys: ["fixture.l2.explain.1"] },
    problems: [singleProblem("fx2-single"), seriesProblem("fx2-series"), parallelProblem("fx2-parallel")],
  };
  const table: Record<string, CircuitTable[string]> = {};
  const addTo = (id: string, entry: CircuitTable[string]): void => {
    table[id] = entry;
  };
  for (const prefix of ["fx1", "fx2"]) {
    addTo(`${prefix}-single`, {
      arrangement: "single",
      bulbs: [{ kind: "unknown" }],
      batteryGivenByStep: { [`${prefix}-single-s1`]: null },
    });
    addTo(`${prefix}-series`, {
      arrangement: "series",
      bulbs: [
        { kind: "given", givenId: `${prefix}-series-g1` },
        { kind: "given", givenId: `${prefix}-series-g2` },
      ],
      batteryGivenByStep: { [`${prefix}-series-s1`]: null },
    });
  }
  addTo("fx2-parallel", {
    arrangement: "parallel",
    bulbs: [
      { kind: "given", givenId: "fx2-parallel-g1" },
      { kind: "given", givenId: "fx2-parallel-g2" },
    ],
    batteryGivenByStep: { "fx2-parallel-s1": null },
  });
  const keys = new Set<string>(collectStructuralKeys());
  for (const lesson of [lesson1, lesson2]) {
    collectLessonKeys(lesson).forEach((k) => keys.add(k));
  }
  for (const slot of ["l1", "l2"] as const) {
    exploreKeys(makeExploreFixture(slot)).forEach((k) => keys.add(k));
  }
  const merged = mergeCatalogues([physicsKeyCatalogue([...keys]), sharedCatalogues]);
  if (!merged.ok) throw new Error("key collision in the app fixture catalogues");
  return {
    lessons: { l1: lesson1, l2: lesson2 },
    catalogues: merged.catalogues,
    circuitTable: table,
    decimalsFor: () => 0,
  };
}

/**
 * The five commands of one state: the correct answer, a wrong answer, a rejected
 * text, `advance` and `setLanguage` to `otherLanguage`. Outside `practise` there
 * is no Step, so the answers use a fixed value and no unit.
 */
export function circuitCommands(
  state: State,
  lesson: LessonConfig,
  otherLanguage: string,
): Command[] {
  const problem = lesson.problems.find((p) => p.id === state.problemId);
  const step =
    problem !== undefined && state.stepIndex !== null ? problem.steps[state.stepIndex] : undefined;
  const correct = step === undefined ? 1 : step.answer.value;
  const unit = step === undefined ? null : step.answer.unit;
  return [
    { type: "submit", text: String(correct), unit },
    { type: "submit", text: String(correct + 1000), unit },
    { type: "submit", text: "", unit },
    { type: "advance" },
    { type: "setLanguage", language: otherLanguage },
  ];
}

/** The five commands of one state, with `setLanguage` switching to the language not in use. */
export function walkCommands(state: State, lesson: LessonConfig): Command[] {
  return circuitCommands(state, lesson, state.language === "en" ? "bn" : "en");
}
