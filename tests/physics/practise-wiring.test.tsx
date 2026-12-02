// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { displayNumber, sharedCatalogues, translate } from "skeleton";
import type { Language, LessonConfig, ProblemConfig } from "skeleton";
import { PractisePanel } from "skeleton/react";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { ASSUMPTION_KEYS } from "../../apps/physics/problems/keys";
import { createEngineOrThrow } from "../../apps/physics/src/catalogues";
import { KEYS } from "../../apps/physics/src/keys";
import type { LessonId } from "../../apps/physics/src/start-hash";
import { answerStep, renderPhysicsApp } from "../helpers/physics-app";

const CONTENT = PHYSICS_CONTENT;
const SLOTS: readonly LessonId[] = ["l1", "l2"];
const LANGUAGES: readonly Language[] = ["en", "bn"];
const BENGALI_ZERO = 0x09e6;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.title = "";
});

function text(key: string, language: Language): string {
  return translate(CONTENT.catalogues, key, language);
}

function shared(key: string, language: Language): string {
  return translate(sharedCatalogues, key, language);
}

function isDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}

function bengaliDigit(ch: string): string {
  return String.fromCharCode(BENGALI_ZERO + (ch.charCodeAt(0) - 0x30));
}

/** Every Western digit becomes the Bengali digit of the same value. */
function allBengali(typed: string): string {
  return Array.from(typed, (ch) => (isDigit(ch) ? bengaliDigit(ch) : ch)).join("");
}

/** Digits alternate: the first digit is Bengali, the second Western, and so on. */
function mixedDigits(typed: string): string {
  let n = 0;
  return Array.from(typed, (ch) => {
    if (!isDigit(ch)) return ch;
    n += 1;
    return n % 2 === 1 ? bengaliDigit(ch) : ch;
  }).join("");
}

function hasBothScripts(typed: string): boolean {
  return /[0-9]/.test(typed) && /[\u09E6-\u09EF]/.test(typed);
}

function allSteps(lesson: LessonConfig): { problem: ProblemConfig; stepId: string }[] {
  return lesson.problems.flatMap((problem) => problem.steps.map((step) => ({ problem, stepId: step.id })));
}

// ---------------------------------------------------------------------------
// PractisePanel on its own: engine, Merged_Catalogue, Lesson_Config, decimalsFor.
// ---------------------------------------------------------------------------

function practiseEngine(lesson: LessonConfig, language: Language) {
  const engine = createEngineOrThrow(lesson, CONTENT.catalogues, language);
  act(() => {
    engine.nextPhase();
    engine.nextPhase();
    engine.nextPhase();
  });
  return engine;
}

function renderPanel(lesson: LessonConfig, language: Language) {
  const engine = practiseEngine(lesson, language);
  render(
    <PractisePanel
      engine={engine}
      catalogues={CONTENT.catalogues}
      lesson={lesson}
      decimalsFor={CONTENT.decimalsFor}
    />,
  );
  return engine;
}

function typeInto(typed: string, unit: string | null): void {
  const input = document.querySelector("input.hh-input");
  const select = document.querySelector("select.hh-select");
  if (!(input instanceof HTMLInputElement)) throw new Error("no answer input");
  fireEvent.change(input, { target: { value: typed } });
  if (select instanceof HTMLSelectElement && unit !== null) {
    fireEvent.change(select, { target: { value: unit } });
  }
  const form = input.closest("form");
  if (form === null) throw new Error("no answer form");
  fireEvent.submit(form);
}

describe("PractisePanel wiring [content]", () => {
  // Every Problem lists its own assumption keys. The four circuit Problems
  // list both shared keys; energy-1 lists only its own key (mains, no battery).
  it("shows every assumption text of each Problem, and both shared texts for the circuit Problems", () => {
    let checked = 0;
    for (const slot of SLOTS) {
      const lesson = CONTENT.lessons[slot];
      for (const language of LANGUAGES) {
        const engine = practiseEngine(lesson, language);
        for (const problem of lesson.problems) {
          const view = render(
            <PractisePanel
              engine={engine}
              catalogues={CONTENT.catalogues}
              lesson={lesson}
              decimalsFor={CONTENT.decimalsFor}
            />,
          );
          const shown = view.container.textContent ?? "";
          expect(problem.assumptionKeys.length, problem.id).toBeGreaterThan(0);
          for (const key of problem.assumptionKeys) {
            expect(shown, `${problem.id} ${key} ${language}`).toContain(text(key, language));
          }
          if (problem.id !== "energy-1") {
            expect(shown, problem.id).toContain(text(ASSUMPTION_KEYS.idealBattery, language));
            expect(shown, problem.id).toContain(text(ASSUMPTION_KEYS.constantResistance, language));
          }
          checked += 1;
          view.unmount();
          // Answer the whole Problem through the engine to reach the next one.
          for (const step of problem.steps) {
            act(() => {
              engine.submit(String(step.answer.value), step.answer.unit);
              engine.advance();
            });
          }
        }
        cleanup();
      }
    }
    expect(checked).toBe(2 * (CONTENT.lessons.l1.problems.length + CONTENT.lessons.l2.problems.length));
  });

  it("builds the unit options from the unit strings of the config", () => {
    let checked = 0;
    for (const slot of SLOTS) {
      const lesson = CONTENT.lessons[slot];
      const engine = practiseEngine(lesson, "en");
      const view = render(
        <PractisePanel
          engine={engine}
          catalogues={CONTENT.catalogues}
          lesson={lesson}
          decimalsFor={CONTENT.decimalsFor}
        />,
      );
      for (const problem of lesson.problems) {
        const units = new Set<string>();
        for (const step of problem.steps) if (step.answer.unit !== null) units.add(step.answer.unit);
        for (const given of problem.givens) if (given.unit !== null) units.add(given.unit);
        const expected = [...units].sort();
        const select = view.container.querySelector("select.hh-select");
        if (!(select instanceof HTMLSelectElement)) throw new Error("no unit select");
        const options = Array.from(select.querySelectorAll("option"))
          .map((o) => o.value)
          .filter((v) => v !== "");
        expect(options, problem.id).toEqual(expected);
        for (const option of options) expect(option.includes("\u2126"), option).toBe(false);
        checked += 1;
        for (const step of problem.steps) {
          act(() => {
            engine.submit(String(step.answer.value), step.answer.unit);
            engine.advance();
          });
        }
      }
      cleanup();
    }
    expect(checked).toBe(CONTENT.lessons.l1.problems.length + CONTENT.lessons.l2.problems.length);
  });

  // Hand-worked: series-1-s1 has the answer 12 Ω. All Bengali digits: "১২".
  // Mixed digits alternate Bengali and Western: "১" then "2" gives "১2".
  // The engine turns Bengali digits into 0-9 before it checks, so both forms
  // read as 12 and the Step is `correct`.
  const VARIANTS = [
    { language: "bn", form: allBengali, name: "all Bengali digits in bn" },
    { language: "bn", form: mixedDigits, name: "mixed digits in bn" },
    { language: "en", form: mixedDigits, name: "mixed digits in en" },
  ] as const;

  for (const variant of VARIANTS) {
    it(`marks every Step correct when the answer is typed with ${variant.name}`, () => {
      let checked = 0;
      let multiDigit = 0;
      for (const slot of SLOTS) {
        const lesson = CONTENT.lessons[slot];
        const engine = renderPanel(lesson, variant.language);
        for (const problem of lesson.problems) {
          for (const step of problem.steps) {
            const typed = variant.form(String(step.answer.value));
            if (hasBothScripts(typed)) multiDigit += 1;
            typeInto(typed, step.answer.unit);
            expect(engine.getState().answerState, `${step.id} typed "${typed}"`).toBe("correct");
            checked += 1;
            fireEvent.click(screen.getByRole("button", { name: shared("ui.practise.advance", variant.language) }));
          }
        }
        cleanup();
      }
      expect(checked).toBe(allSteps(CONTENT.lessons.l1).length + allSteps(CONTENT.lessons.l2).length);
      if (variant.form === mixedDigits) expect(multiDigit).toBeGreaterThan(0);
    });
  }

  it("passes the typed text to submit unchanged", () => {
    const lesson = CONTENT.lessons.l1;
    const engine = practiseEngine(lesson, "bn");
    const submit = vi.spyOn(engine, "submit");
    render(
      <PractisePanel
        engine={engine}
        catalogues={CONTENT.catalogues}
        lesson={lesson}
        decimalsFor={CONTENT.decimalsFor}
      />,
    );
    const unit = lesson.problems[0].steps[0].answer.unit;
    typeInto("  ১2abc ", unit);
    typeInto("৬", unit);
    expect(submit.mock.calls[0]).toEqual(["  ১2abc ", unit]);
    expect(submit.mock.calls[1]).toEqual(["৬", unit]);
  });
});

// ---------------------------------------------------------------------------
// Displayed (value, unit) pairs.
// ---------------------------------------------------------------------------

function unitsOf(lesson: LessonConfig): string[] {
  const units = new Set<string>();
  for (const problem of lesson.problems) {
    for (const step of problem.steps) if (step.answer.unit !== null) units.add(step.answer.unit);
    for (const given of problem.givens) if (given.unit !== null) units.add(given.unit);
  }
  const explore = lesson.predict.data as { quantities: { unit: string }[]; outputs: { unit: string }[] };
  for (const q of explore.quantities) units.add(q.unit);
  for (const o of explore.outputs) units.add(o.unit);
  return [...units];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

function pairKey(value: number, unit: string): string {
  return `${String(value)}|${unit}`;
}

/** Every "<number> <unit>" pair in `source`, as normalised keys. */
function pairsIn(source: string, units: string[]): string[] {
  const alt = [...units]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join("|");
  const re = new RegExp(`(\\d+(?:\\.\\d+)?) (${alt})(?!\\p{L})`, "gu");
  return Array.from(source.matchAll(re), (m) => pairKey(Number(m[1]), m[2] as string));
}

function answerPairs(lesson: LessonConfig, problems: ProblemConfig[]): Set<string> {
  const out = new Set<string>();
  for (const problem of problems) {
    for (const step of problem.steps) {
      const unit = step.answer.unit;
      if (unit === null) continue;
      out.add(pairKey(step.answer.value, unit));
      out.add(pairKey(Number(displayNumber(step.answer.value, CONTENT.decimalsFor(step.id))), unit));
    }
  }
  void lesson;
  return out;
}

function givenPairs(lesson: LessonConfig): Set<string> {
  const out = new Set<string>();
  for (const problem of lesson.problems) {
    for (const given of problem.givens) {
      if (given.unit === null) continue;
      out.add(pairKey(given.value, given.unit));
      out.add(pairKey(Number(displayNumber(given.value, CONTENT.decimalsFor(given.id))), given.unit));
    }
  }
  return out;
}

function givenBulbLabel(problem: ProblemConfig, givenId: string): string {
  const given = problem.givens.find((g) => g.id === givenId);
  if (given === undefined) throw new Error(`no given ${givenId}`);
  const number = displayNumber(given.value, CONTENT.decimalsFor(given.id));
  return given.unit === null ? number : `${number} ${given.unit}`;
}

function startApp(slot: LessonId, language: Language): void {
  renderPhysicsApp({ content: CONTENT, startHash: slot === "l2" ? "#lesson-2" : "", strict: false });
  if (language === "bn") {
    const button = document.querySelector('.hh-language button[lang="bn"]');
    if (button === null) throw new Error("no language button");
    fireEvent.click(button);
  }
}

function click(name: string): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

function toPractise(slot: LessonId, language: Language): void {
  const data = CONTENT.lessons[slot].predict.data as { actionKey: string };
  fireEvent.click(screen.getAllByRole("radio")[0]);
  click(shared("ui.phase.next", language));
  click(text(data.actionKey, language));
  click(shared("ui.phase.next", language));
  click(shared("ui.phase.start-practise", language));
}

interface CircuitView {
  labels: string[];
  name: string;
  classes: string[];
}

function circuitView(): CircuitView {
  const svg = document.querySelector("svg.hh-circuit");
  if (svg === null) throw new Error("no circuit drawing");
  return {
    labels: Array.from(svg.querySelectorAll(".hh-bulb__label"), (n) => n.textContent ?? ""),
    name: svg.getAttribute("aria-label") ?? "",
    classes: Array.from(svg.querySelectorAll("g.hh-bulb"), (n) => n.getAttribute("class") ?? ""),
  };
}

// Hand-worked, parallel-1: the bulbs are the Given_Values g2 and g3, 6 Ω and
// 12 Ω. The labels read "6 Ω" and "12 Ω". The answers are 4 Ω, 3 A and 1 A, so
// no label and no part of the accessible name equals one of them.
// The battery voltage label of the Step is the mapped Given_Value, for example power-1-s3 shows
// "6 V" (power-1-g3), and nothing for the energy-1 Steps. It is a Given_Value, not an answer,
// and the answers of power-1 are 6 W, 24 Ω and 1.5 W.
function expectCircuitOf(
  problem: ProblemConfig,
  stepId: string,
  language: Language,
  units: string[],
  answers: Set<string>,
): void {
  const entry = CONTENT.circuitTable[problem.id];
  if (entry === undefined) throw new Error(`no circuit entry ${problem.id}`);
  const view = circuitView();
  const batteryId = entry.batteryGivenByStep[stepId];
  const batteryNode = document.querySelector("svg.hh-circuit .hh-circuit__battery-voltage");
  if (batteryId === null || batteryId === undefined) {
    expect(batteryNode, stepId).toBeNull();
  } else {
    expect(batteryNode?.textContent, stepId).toBe(givenBulbLabel(problem, batteryId));
    expect(answers.has(pairsIn(batteryNode?.textContent ?? "", units).join("")), stepId).toBe(false);
  }
  const marker = text(KEYS.circuit.unknownMarker, language);
  const expectedLabels = entry.bulbs.map((bulb) =>
    bulb.kind === "unknown" ? marker : givenBulbLabel(problem, bulb.givenId),
  );
  expect(view.labels, problem.id).toEqual(expectedLabels);
  const givenKeys = entry.bulbs.flatMap((bulb) =>
    bulb.kind === "unknown" ? [] : pairsIn(givenBulbLabel(problem, bulb.givenId), units),
  );
  expect(pairsIn(view.labels.join(" "), units), problem.id).toEqual(givenKeys);
  expect(pairsIn(view.name, units), problem.id).toEqual(givenKeys);
  for (const key of [...pairsIn(view.labels.join(" "), units), ...pairsIn(view.name, units)]) {
    expect(answers.has(key), `${problem.id} shows the answer pair ${key}`).toBe(false);
  }
}

describe("practise circuit shows no answer [content]", () => {
  for (const slot of SLOTS) {
    for (const language of LANGUAGES) {
      it(`${slot} in ${language}: pending shows only given-bulb labels, correct keeps the marker`, () => {
        const lesson = CONTENT.lessons[slot];
        const units = unitsOf(lesson);
        startApp(slot, language);
        toPractise(slot, language);
        let pending = 0;
        let unknownChecked = 0;
        for (const problem of lesson.problems) {
          const answers = answerPairs(lesson, [problem]);
          for (const step of problem.steps) {
            expect(document.querySelector(".hh-bulb--dark"), step.id).not.toBeNull();
            expectCircuitOf(problem, step.id, language, units, answers);
            pending += 1;
            answerStep(lesson, problem.id, step.id, language);
            expectCircuitOf(problem, step.id, language, units, answers);
            const entry = CONTENT.circuitTable[problem.id];
            if (entry !== undefined && entry.bulbs.some((b) => b.kind === "unknown")) {
              expect(circuitView().labels).toContain(text(KEYS.circuit.unknownMarker, language));
              unknownChecked += 1;
            }
            click(shared("ui.practise.advance", language));
          }
        }
        expect(pending).toBe(allSteps(lesson).length);
        expect(unknownChecked).toBeGreaterThan(0);
      });

      it(`${slot} in ${language}: an unknown-marker bulb keeps the marker when the Step is revealed`, () => {
        const lesson = CONTENT.lessons[slot];
        const units = unitsOf(lesson);
        let revealedChecks = 0;
        for (const target of lesson.problems) {
          const entry = CONTENT.circuitTable[target.id];
          if (entry === undefined || !entry.bulbs.some((b) => b.kind === "unknown")) continue;
          startApp(slot, language);
          toPractise(slot, language);
          for (const problem of lesson.problems) {
            if (problem.id === target.id) break;
            for (const step of problem.steps) {
              answerStep(lesson, problem.id, step.id, language);
              click(shared("ui.practise.advance", language));
            }
          }
          const first = target.steps[0];
          let tries = 0;
          while (document.querySelector(".hh-result .hh-revealed") === null) {
            tries += 1;
            if (tries > target.budget) throw new Error(`${target.id} was not revealed within its budget`);
            typeInto("999999", first.answer.unit);
          }
          expectCircuitOf(target, first.id, language, units, answerPairs(lesson, [target]));
          expect(circuitView().labels).toContain(text(KEYS.circuit.unknownMarker, language));
          expect(document.querySelector(".hh-bulb--dark")).not.toBeNull();
          revealedChecks += 1;
          cleanup();
        }
        expect(revealedChecks).toBeGreaterThan(0);
      });
    }
  }
});

describe("explore steps show no answer [content]", () => {
  for (const slot of SLOTS) {
    for (const language of LANGUAGES) {
      it(`${slot} in ${language}: no Step answer pair appears, and both assumptions are shown`, () => {
        const lesson = CONTENT.lessons[slot];
        const units = unitsOf(lesson);
        const answers = answerPairs(lesson, lesson.problems);
        const givens = givenPairs(lesson);
        const data = lesson.predict.data as { actionKey: string };
        const both = [
          text(ASSUMPTION_KEYS.idealBattery, language),
          text(ASSUMPTION_KEYS.constantResistance, language),
        ];

        const inspect = (label: string): void => {
          const root = document.querySelector(".hh-root");
          if (root === null) throw new Error("no root");
          const names = Array.from(root.querySelectorAll("[aria-label]"), (n) => n.getAttribute("aria-label") ?? "");
          const shown = [root.textContent ?? "", ...names].join(" ");
          for (const key of pairsIn(shown, units)) {
            if (givens.has(key)) continue;
            expect(answers.has(key), `${label} shows the answer pair ${key}`).toBe(false);
          }
        };

        startApp(slot, language);
        // Predict.
        for (const sentence of both) expect(document.body.textContent, "predict").toContain(sentence);
        inspect("predict");
        fireEvent.click(screen.getAllByRole("radio")[0]);
        click(shared("ui.phase.next", language));
        // Observe, before and after the action.
        for (const sentence of both) expect(document.body.textContent, "observe").toContain(sentence);
        inspect("observe before");
        click(text(data.actionKey, language));
        for (const sentence of both) expect(document.body.textContent, "observe after").toContain(sentence);
        inspect("observe after");
        // The visible bulb names are left out: text content joins "15 Ω" and "Second bulb" with no space.
        const body = document.body.cloneNode(true) as HTMLElement;
        body.querySelectorAll(".hh-bulb__name").forEach((n) => n.remove());
        expect(pairsIn(body.textContent ?? "", units).length).toBeGreaterThan(0);
      });
    }
  }
});
