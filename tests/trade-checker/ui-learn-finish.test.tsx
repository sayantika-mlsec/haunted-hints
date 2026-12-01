// @vitest-environment jsdom
// Reproduces the Learn finish bug. These cases fail while the Start button comes back on the last step
// and while no finish box replaces the Completed screen.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { buildLearnPlan } from "../../apps/trade-checker/src/learn/plan";
import type { PlannedStep } from "../../apps/trade-checker/src/learn/plan";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

afterEach(() => {
  cleanup();
});

const text = (key: string, language: Language): string => translate(STATIC_CATALOGUES, key, language);

// The finish texts are spelled out here so the test reads the same before and after the keys exist.
const FINISHED_TITLE: Record<Language, string> = {
  en: "You have finished all the lessons!",
  bn: "আপনি সব পাঠ শেষ করেছেন!",
};
const PRACTISE_AGAIN: Record<Language, string> = { en: "Practise again", bn: "আবার অনুশীলন করুন" };
const FINAL_ANSWERS: Record<Language, string> = { en: "Final answers", bn: "চূড়ান্ত উত্তর" };

function buttonsWith(label: string): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll("button")).filter((b) => b.textContent === label);
}

function mustButton(label: string): HTMLButtonElement {
  const found = buttonsWith(label);
  if (found.length !== 1) throw new Error(`expected one button "${label}", found ${String(found.length)}`);
  return found[0];
}

function control(label: string): HTMLInputElement {
  const found = Array.from(document.querySelectorAll("label"))
    .filter((l) => l.textContent === label)
    .map((l) => document.getElementById(l.htmlFor) as HTMLInputElement);
  expect(found).toHaveLength(1);
  return found[0];
}

function submit(language: Language, answer: string, unit: string | null): void {
  const box = control(text("ui.practise.answer-label", language));
  fireEvent.change(box, { target: { value: answer } });
  if (unit !== null) fireEvent.change(control(text("ui.practise.unit-label", language)), { target: { value: unit } });
  fireEvent.submit(box.closest("form") as HTMLFormElement);
}

function planSteps(): readonly PlannedStep[] {
  const analysis = analyseTrade(toRaw({ ...initialForm(), touched: true }));
  if (analysis.kind !== "ready") throw new Error("the default position is not ready");
  return buildLearnPlan(analysis, STATIC_CATALOGUES).steps;
}

const finishRegion = (language: Language): HTMLElement | null => {
  const heading = Array.from(document.querySelectorAll("h2")).find((h) => h.textContent === FINISHED_TITLE[language]);
  return heading === undefined ? null : heading.closest("section");
};

/**
 * Starts Learn in the given language and resolves every step, then stops before the last Continue press.
 * A revealed step takes four wrong answers (hint 1, hint 2, hint 3, then the step is shown).
 * Returns the prompt text of each step as it was on screen.
 */
function runUntilAllResolved(language: Language, revealIndex: number | null): string[] {
  render(<TradeApp applyTitle={vi.fn()} />);
  if (language === "bn") {
    const bn = document.querySelector<HTMLElement>('.hh-language button[lang="bn"]');
    if (bn === null) throw new Error("no language button");
    fireEvent.click(bn);
  }
  const steps = planSteps();
  fireEvent.click(mustButton(text("trade.learn.start", language)));
  fireEvent.click(mustButton(text("ui.phase.next", language)));
  fireEvent.click(mustButton(text("ui.phase.next", language)));
  fireEvent.click(mustButton(text("ui.phase.start-practise", language)));
  const prompts: string[] = [];
  steps.forEach((step, i) => {
    prompts.push(document.querySelector(".hh-prompt")?.textContent ?? "");
    if (i === revealIndex) {
      for (let n = 0; n < 4; n += 1) submit(language, "0.001", step.unit);
      expect(document.querySelector(".hh-revealed__solution")).not.toBeNull();
    } else {
      submit(language, step.answerText, step.unit);
    }
    if (i < steps.length - 1) fireEvent.click(mustButton(text("ui.practise.advance", language)));
  });
  return prompts;
}

const CASES: ReadonlyArray<{ name: string; language: Language; reveal: number | null }> = [
  { name: "every step correct, English", language: "en", reveal: null },
  { name: "one step revealed, English", language: "en", reveal: 1 },
  { name: "every step correct, Bengali", language: "bn", reveal: null },
  { name: "one step revealed, Bengali", language: "bn", reveal: 1 },
];

describe("Learn finish: Finish_Box instead of a new Start", () => {
  for (const c of CASES) {
    it(`${c.name}: no Start or Leave once every step is resolved, then the Finish_Box after Continue`, () => {
      const { language } = c;
      const prompts = runUntilAllResolved(language, c.reveal);
      const steps = planSteps();

      // Every step is resolved, the phase is not completed yet.
      expect(buttonsWith(text("trade.learn.start", language))).toHaveLength(0);
      expect(buttonsWith(text("trade.learn.leave", language))).toHaveLength(0);
      expect(buttonsWith(text("ui.practise.advance", language))).toHaveLength(1);
      expect(document.querySelector(".hh-practise")).not.toBeNull();
      expect(finishRegion(language)).toBeNull();

      // Continue completes the phase.
      fireEvent.click(mustButton(text("ui.practise.advance", language)));
      const box = finishRegion(language);
      expect(box).not.toBeNull();
      const content = box?.textContent ?? "";
      expect(content).toContain(FINAL_ANSWERS[language]);
      steps.forEach((step, i) => {
        expect(content).toContain(prompts[i]);
        expect(content).toContain(step.answerText);
        // A money answer shows its currency symbol right before the number, for example "\u20b948.00".
        if (step.unit !== null) expect(content).toContain(step.unit + step.answerText);
      });
      expect(box?.querySelectorAll("button")).toHaveLength(1);
      expect(buttonsWith(PRACTISE_AGAIN[language])).toHaveLength(1);
      expect(buttonsWith(text("trade.learn.start", language))).toHaveLength(0);
      expect(buttonsWith(text("trade.learn.leave", language))).toHaveLength(0);
    });
  }
});
