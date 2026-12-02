// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import type { Language } from "skeleton";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
afterEach(cleanup);
const text = (key: string, language: Language): string => translate(STATIC_CATALOGUES, key, language);
function openSimulate(language: Language): void {
  render(<TradeApp applyTitle={vi.fn()} />);
  if (language === "bn") {
    const button = document.querySelector<HTMLElement>('.hh-language button[lang="bn"]');
    if (button === null) throw new Error("no language button");
    fireEvent.click(button);
  }
  const name = text("trade.tabs.simulate", language);
  const tab = Array.from(document.querySelectorAll('[role="tab"]')).filter((el) => el.textContent === name);
  expect(tab).toHaveLength(1);
  fireEvent.click(tab[0]);
  const label = text("trade.sim.field.win-rate", language);
  const field = Array.from(document.querySelectorAll("label")).filter((l) => l.textContent === label);
  expect(field).toHaveLength(1);
  fireEvent.change(document.getElementById(field[0].htmlFor) as HTMLInputElement, { target: { value: "0" } });
}
describe("Simulate result lines: number spans", () => {
  it.each<Language>(["en", "bn"])("puts each filled number of the first two lines in its own span (%s)", (language) => {
    // Win rate 0: every trade loses, so the longest streak is 100 (trades per run), the share is 100.0%,
    // and the checked streak length is the default 5.
    openSimulate(language);
    const lines = Array.from(document.querySelectorAll(".trade-sim-results > p"));
    expect(lines).toHaveLength(3);
    const longest = fillTemplate(text("trade.sim.result.longest", language), { streak: displayNumber(100, 0) });
    const chance = fillTemplate(text("trade.sim.result.chance", language), {
      share: displayNumber(100, 1),
      length: displayNumber(5, 0),
    });
    expect(lines[0].textContent).toBe(longest);
    expect(lines[1].textContent).toBe(chance);
    const spans = (line: Element): string[] =>
      Array.from(line.querySelectorAll("span.trade-sim-figure")).map((s) => s.textContent ?? "");
    expect(spans(lines[0])).toEqual([displayNumber(100, 0)]);
    expect(spans(lines[1])).toEqual([displayNumber(100, 1), displayNumber(5, 0)]);
    expect(lines[2].classList.contains("trade-sim-note")).toBe(true);
    expect(lines[2].querySelector("span")).toBeNull();
  });
});
