// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { buildLearnPlan } from "../../apps/trade-checker/src/learn/plan";
import type { LearnPlan } from "../../apps/trade-checker/src/learn/plan";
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

function planFor(profile: Profile): LearnPlan {
  const analysis = analyseTrade(toRaw({ ...initialForm(), profile, sharesOverride: "", touched: true }));
  if (analysis.kind !== "ready") throw new Error("position is not ready");
  return buildLearnPlan(analysis, STATIC_CATALOGUES);
}

function toPractise(profile: Profile): void {
  render(<TradeApp applyTitle={vi.fn()} />);
  setMarket(profile);
  fireEvent.change(control(text("trade.field.shares-override")), { target: { value: "" } });
  fireEvent.click(mustButton(text("trade.learn.start")));
  fireEvent.click(mustButton(text("ui.phase.next")));
  fireEvent.click(mustButton(text("ui.phase.next")));
  fireEvent.click(mustButton(text("ui.phase.start-practise")));
}

const unitBox = (): HTMLSelectElement | null => document.querySelector<HTMLSelectElement>(".hh-practise select.hh-select");

function answer(value: string): void {
  const box = control(text("ui.practise.answer-label"));
  fireEvent.change(box, { target: { value } });
  fireEvent.submit(box.closest("form") as HTMLFormElement);
}

function advance(): void {
  fireEvent.click(mustButton(text("ui.practise.advance")));
}

describe("Learn money input", () => {
  it("starts the money steps on the symbol and gives the share step no unit box (India)", () => {
    const plan = planFor("india-stock-delivery");
    const [shares, priceRisk, profit, breakEven] = plan.steps;
    toPractise("india-stock-delivery");
    // Shares step: no unit box, and a correct count is taken.
    expect(unitBox()).toBeNull();
    answer(shares.answerText);
    advance();
    // Price risk step: the box starts on the rupee sign, and it is back on it after a wrong try.
    expect(unitBox()!.value).toBe("\u20b9");
    fireEvent.change(unitBox()!, { target: { value: "" } });
    answer("0.001");
    expect(unitBox()!.value).toBe("\u20b9");
    answer(priceRisk.answerText);
    advance();
    expect(unitBox()!.value).toBe("\u20b9");
    answer(profit.answerText);
    advance();
    expect(unitBox()!.value).toBe("\u20b9");
    answer(breakEven.answerText);
    expect(document.querySelector(".hh-result__correct")).not.toBeNull();
  });

  it("starts on the dollar sign for the US profile", () => {
    const plan = planFor("us-stock-etf");
    toPractise("us-stock-etf");
    answer(plan.steps[0].answerText);
    advance();
    expect(unitBox()!.value).toBe("$");
  });
});
