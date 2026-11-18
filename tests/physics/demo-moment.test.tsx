// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { DEMO_BUDGET, displayNumber, sharedCatalogues, translate } from "skeleton";
import type { Language, LessonConfig } from "skeleton";
import { DEMO_MISCONCEPTION } from "../../apps/physics/problems/demo-reference";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { KEYS } from "../../apps/physics/src/keys";
import { parallelResistance, seriesResistance } from "../../apps/physics/src/physics/index";
import { renderPhysicsApp } from "../helpers/physics-app";

const CONTENT = PHYSICS_CONTENT;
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

function bengaliDigits(typed: string): string {
  return Array.from(typed, (ch) =>
    ch >= "0" && ch <= "9" ? String.fromCharCode(BENGALI_ZERO + (ch.charCodeAt(0) - 0x30)) : ch,
  ).join("");
}

function click(name: string): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

function submitText(typed: string, unit: string | null): void {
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

function bulbs(): Element[] {
  return Array.from(document.querySelectorAll("svg.hh-circuit g.hh-bulb"));
}

function circuitName(): string {
  return document.querySelector("svg.hh-circuit")?.getAttribute("aria-label") ?? "";
}

function budgetText(remaining: number, language: Language): string {
  return `${shared("ui.budget.label", language)} ${displayNumber(remaining, 0)} ${shared("ui.budget.of", language)} ${displayNumber(DEMO_BUDGET, 0)}`;
}

function onlyText(selector: string): string {
  const nodes = document.querySelectorAll(selector);
  expect(nodes, selector).toHaveLength(1);
  return nodes[0]?.textContent ?? "";
}

function demoParts(lesson: LessonConfig) {
  const problem = lesson.problems.find((p) => p.id === DEMO_MISCONCEPTION.problemId);
  const step = problem?.steps.find((s) => s.id === DEMO_MISCONCEPTION.stepId);
  const check = step?.misconceptions.find((m) => m.id === DEMO_MISCONCEPTION.checkId);
  if (problem === undefined || step === undefined || check === undefined) {
    throw new Error("the demo misconception does not point at a Problem, Step and check");
  }
  const resistances = DEMO_MISCONCEPTION.resistanceGivenIds.map((id) => {
    const given = problem.givens.find((g) => g.id === id);
    if (given === undefined) throw new Error(`no given ${id}`);
    return given.value;
  });
  return { problem, step, check, resistances };
}

// Hand-worked sequence for the demo Step (parallel-1-s1, 6 Ω and 12 Ω in
// parallel, budget DEMO_BUDGET):
//   1. Nothing submitted. Answer_State `pending`, both bulbs `dark`,
//      budget text shows DEMO_BUDGET of DEMO_BUDGET.
//   2. The series sum 6 + 12 = 18 is typed with the unit Ω. It matches the
//      "added as if in series" check, so Answer_State is `wrong`, both bulbs
//      `flicker`, and the budget is DEMO_BUDGET - 1.
//   3. The parallel value 6 × 12 ÷ (6 + 12) = 72 ÷ 18 = 4 is typed. Answer_State
//      is `correct`, both bulbs are `lit`, and the budget stays at
//      DEMO_BUDGET - 1 because a correct answer costs nothing.
for (const language of ["en", "bn"] as const) {
  describe(`demo moment in ${language} [content]`, () => {
    it("goes pending/dark, then wrong/flicker with the budget one lower, then correct/lit", () => {
      const lesson = CONTENT.lessons.l2;
      const { step, check, resistances } = demoParts(lesson);
      renderPhysicsApp({ content: CONTENT, startHash: "#lesson-2", strict: false });
      if (language === "bn") {
        const button = document.querySelector('.hh-language button[lang="bn"]');
        if (button === null) throw new Error("no language button");
        fireEvent.click(button);
      }
      expect(document.querySelector(".hh-root")?.getAttribute("lang")).toBe(language);

      // Predict, observe, explain, then the first Problem of Lesson 2.
      const data = lesson.predict.data as { actionKey: string };
      fireEvent.click(screen.getAllByRole("radio")[0]);
      click(shared("ui.phase.next", language));
      click(text(data.actionKey, language));
      click(shared("ui.phase.next", language));
      click(shared("ui.phase.start-practise", language));
      expect(onlyText(".hh-step-position")).toContain(" 1 ");
      expect(onlyText("h3.hh-prompt")).toBe(text(step.promptKey, language));

      // 1. pending and dark, full budget.
      expect(bulbs()).toHaveLength(2);
      for (const bulb of bulbs()) expect(bulb.classList.contains("hh-bulb--dark")).toBe(true);
      expect(onlyText(".hh-budget")).toBe(budgetText(DEMO_BUDGET, language));
      expect(document.querySelector(".hh-feedback__misconception")).toBeNull();

      // 2. wrong and flicker, budget one lower.
      const series = seriesResistance(resistances);
      const typedWrong = language === "bn" ? bengaliDigits(String(series)) : String(series);
      submitText(typedWrong, step.answer.unit);
      expect(onlyText(".hh-feedback__name")).toBe(text(check.nameKey, language));
      expect(onlyText(".hh-feedback__reason")).toBe(text(check.reasonKey, language));
      expect(text(check.nameKey, language)).not.toBe(text(check.reasonKey, language));
      expect(onlyText(".hh-budget")).toBe(budgetText(DEMO_BUDGET - 1, language));
      expect(bulbs()).toHaveLength(2);
      for (const bulb of bulbs()) expect(bulb.classList.contains("hh-bulb--flicker")).toBe(true);
      expect(circuitName()).toContain(text(KEYS.circuit.state.flicker, language));

      // 3. correct and lit, budget unchanged.
      const parallel = parallelResistance(resistances);
      const typedRight = language === "bn" ? bengaliDigits(String(parallel)) : String(parallel);
      submitText(typedRight, step.answer.unit);
      expect(onlyText(".hh-result__correct")).toContain(shared("ui.practise.step-correct", language));
      expect(bulbs()).toHaveLength(2);
      for (const bulb of bulbs()) expect(bulb.classList.contains("hh-bulb--lit")).toBe(true);
      expect(circuitName()).toContain(text(KEYS.circuit.state.lit, language));
      expect(onlyText(".hh-budget")).toBe(budgetText(DEMO_BUDGET - 1, language));
    });
  });
}
