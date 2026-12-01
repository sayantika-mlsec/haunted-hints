// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import type { Language } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { buildLearnPlan } from "../../apps/trade-checker/src/learn/plan";
import type { LearnPlan } from "../../apps/trade-checker/src/learn/plan";
import { setMarket } from "../helpers/set-market";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { stepGivensOf } from "../../apps/trade-checker/ui/learn-panel";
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

function planFor(): LearnPlan {
  const analysis = analyseTrade(toRaw({ ...initialForm(), profile: "india-stock-delivery", sharesOverride: "", touched: true }));
  if (analysis.kind !== "ready") throw new Error("position is not ready");
  return buildLearnPlan(analysis, STATIC_CATALOGUES);
}

function toPractise(): void {
  render(<TradeApp applyTitle={vi.fn()} />);
  setMarket("india-stock-delivery");
  fireEvent.change(control(text("trade.field.shares-override")), { target: { value: "" } });
  fireEvent.click(mustButton(text("trade.learn.start")));
  fireEvent.click(mustButton(text("ui.phase.next")));
  fireEvent.click(mustButton(text("ui.phase.next")));
  fireEvent.click(mustButton(text("ui.phase.start-practise")));
}

function answer(value: string, unit: string | null): void {
  const box = control(text("ui.practise.answer-label"));
  fireEvent.change(box, { target: { value } });
  if (unit !== null) fireEvent.change(control(text("ui.practise.unit-label")), { target: { value: unit } });
  fireEvent.submit(box.closest("form") as HTMLFormElement);
}

function advance(): void {
  fireEvent.click(mustButton(text("ui.practise.advance")));
}

/** The text of the given line that starts with the label, or null. */
function givenLine(labelKey: string): string | null {
  const label = text(labelKey);
  const hit = Array.from(document.querySelectorAll(".hh-practise li")).filter(
    (li) => li.querySelector(".hh-given__label")?.textContent === label,
  );
  return hit.length === 0 ? null : (hit[0].textContent ?? null);
}

describe("Learn shows the givens of the current step", () => {
  // India stock delivery default example with the share count left to the calculator. The numbers come
  // from the plan; its hand-worked values are in learn-step-givens.test.ts.
  const plan = planFor();
  const [shares, priceRisk, profit] = plan.steps;
  const nbsp = "\u00a0";

  it("walks through the four steps with their givens, all present before any hint", () => {
    toPractise();
    // Shares step: risk per trade with the percent sign after the number, and no loss-per-share given.
    const risk = plan.stepGivens.shares![0]!;
    expect(givenLine("trade.learn.given.risk-per-trade")).toBe(
      `${text("trade.learn.given.risk-per-trade")} ${displayNumber(risk.value, risk.decimals)}${nbsp}%`,
    );
    expect(document.querySelector(".hh-practise")!.textContent).not.toContain("loss");
    expect(givenLine("trade.learn.given.cost-at-target")).toBeNull();
    answer(shares.answerText, shares.unit);
    advance();
    // Price risk step: only the base givens.
    expect(givenLine("trade.learn.given.risk-per-trade")).toBeNull();
    expect(givenLine("trade.learn.given.cost-at-target")).toBeNull();
    answer(priceRisk.answerText, priceRisk.unit);
    advance();
    // Profit step: the cost if sold at the target.
    const cost = plan.stepGivens["net-target-profit"]![0]!;
    expect(givenLine("trade.learn.given.cost-at-target")).toBe(
      `${text("trade.learn.given.cost-at-target")} ${cost.unit}${displayNumber(cost.value, cost.decimals)}`,
    );
    answer(profit.answerText, profit.unit);
    advance();
    // Break-even step: the three givens.
    for (const id of ["sell-rate", "sell-flat-cost", "buy-side-cost"]) {
      const g = plan.stepGivens["break-even"]!.find((x) => x.id === id)!;
      expect(givenLine(`trade.learn.given.${id}`)).toBe(
        g.unit === "%"
          ? `${text(`trade.learn.given.${id}`)} ${displayNumber(g.value, g.decimals)}${nbsp}%`
          : `${text(`trade.learn.given.${id}`)} ${g.unit}${displayNumber(g.value, g.decimals)}`,
      );
    }
    expect(givenLine("trade.learn.given.cost-at-target")).toBeNull();
  });

  it("shows the hidden label, with no unit, for a given equal to an unanswered answer", () => {
    const cost = plan.stepGivens["net-target-profit"]![0]!;
    const costText = displayNumber(cost.value, cost.decimals);
    const fmt = createFormatter(new Set([costText]), text("trade.learn.hidden"));
    const views = stepGivensOf(plan.stepGivens, fmt, (key) => text(key)).byStep["net-target-profit"]!;
    expect(views[0]!.text).toBe("Hidden");
    expect(views[0]!.hidden).toBe(true);
    const shown = stepGivensOf(plan.stepGivens, createFormatter(new Set(), "Hidden"), (key) => text(key));
    expect(shown.byStep["net-target-profit"]![0]!.text).toBe(costText);
    expect(shown.byStep["net-target-profit"]![0]!.hidden).toBe(false);
  });
});
