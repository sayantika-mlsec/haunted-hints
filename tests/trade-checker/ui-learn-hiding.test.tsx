// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { buildLearnPlan } from "../../apps/trade-checker/src/learn/plan";
import type { PlannedStep } from "../../apps/trade-checker/src/learn/plan";
import { PROFILES } from "../../apps/trade-checker/fees/types";
import type { Profile } from "../../apps/trade-checker/fees/types";
import { setMarket } from "../helpers/set-market";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

afterEach(() => {
  cleanup();
});

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);

function mustButton(label: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).filter((b) => b.textContent === label);
  expect(found).toHaveLength(1);
  return found[0];
}

function control(label: string): HTMLInputElement {
  const found = Array.from(document.querySelectorAll("label"))
    .filter((l) => l.textContent === label)
    .map((l) => document.getElementById(l.htmlFor) as HTMLInputElement);
  expect(found).toHaveLength(1);
  return found[0];
}

function toPractise(profile: string): void {
  render(<TradeApp applyTitle={vi.fn()} />);
  setMarket(profile as Profile);
  fireEvent.click(mustButton(text("trade.learn.start")));
  fireEvent.click(mustButton(text("ui.phase.next")));
  fireEvent.click(mustButton(text("ui.phase.next")));
  fireEvent.click(mustButton(text("ui.phase.start-practise")));
}

function planFor(profile: string): readonly PlannedStep[] {
  const analysis = analyseTrade(toRaw({ ...initialForm(), profile, touched: true }));
  if (analysis.kind !== "ready") throw new Error("position is not ready for " + profile);
  return buildLearnPlan(analysis, STATIC_CATALOGUES).steps;
}

/** True when the number text appears as a whole number token in the rendered text. */
function shown(answerText: string): boolean {
  const escaped = answerText.replace(/[.]/g, "\\.");
  return new RegExp(`(^|[^0-9.,])${escaped}($|[^0-9]|\\.(?![0-9]))`).test(document.body.textContent);
}

function submit(answer: string, unit: string | null): void {
  const box = control(text("ui.practise.answer-label"));
  fireEvent.change(box, { target: { value: answer } });
  if (unit !== null) fireEvent.change(control(text("ui.practise.unit-label")), { target: { value: unit } });
  fireEvent.submit(box.closest("form") as HTMLFormElement);
}

// The note sentence holds the word too, so it is taken out first and only the labels are counted.
const hiddenLabelCount = (): number =>
  document.body.textContent.split(text("trade.learn.hidden-note")).join("").split(text("trade.learn.hidden")).length - 1;

describe("Learning mode hides unresolved answers", () => {
  for (const profile of PROFILES) {
    it(`hides each unresolved answer and shows it again once resolved (${profile})`, () => {
      const steps = planFor(profile);
      expect(steps.length).toBeGreaterThan(0);
      toPractise(profile);
      for (const step of steps) expect(shown(step.answerText)).toBe(false);
      expect(hiddenLabelCount()).toBeGreaterThan(0);

      const first = steps[0];
      submit(first.answerText, first.unit);
      expect(shown(first.answerText)).toBe(true);
      for (const step of steps.slice(1)) expect(shown(step.answerText)).toBe(false);
    });
  }

  it("runs the full ladder through the rendered panel", () => {
    const profile = PROFILES[0];
    const steps = planFor(profile);
    const first = steps[0];
    toPractise(profile);
    const unit = first.unit;
    const level = (): string | null => document.querySelector(".hh-feedback__hint .hh-feedback__level")?.textContent ?? null;
    const levelText = (n: number): string => `${text("ui.feedback.hint-level-label")} ${n}`;

    submit("0.001", unit);
    expect(level()).toBe(levelText(1));
    submit("0.001", unit);
    expect(level()).toBe(levelText(2));
    submit("0.001", unit);
    expect(level()).toBe(levelText(3));
    expect(document.querySelector(".hh-revealed")).toBeNull();
    submit("0.001", unit);
    expect(document.querySelector(".hh-revealed__solution")).not.toBeNull();
    expect(shown(first.answerText)).toBe(true);
  });
});
