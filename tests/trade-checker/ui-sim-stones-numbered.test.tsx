// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { CURRENCY_KEY } from "../../apps/trade-checker/src/currency";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { SimulatorPanel } from "../../apps/trade-checker/ui/simulator-panel";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";
afterEach(cleanup);
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
// Hand-worked (Requirement 193): 2 x 1.875rem = 3.75rem = 60px wide and 2 x 2.375rem = 4.75rem = 76px high.
// A streak of 21 (0% wins, 21 trades) draws min(21, 20) = 20 stones numbered 1 to 20, and "+1 more" (21 - 20).
function draw(language: Language, winRate: string, trades: number, hidden: readonly string[] = []): void {
  const t = (key: string): string => translate(STATIC_CATALOGUES, key, language);
  const analysis = analyseTrade(toRaw({ ...initialForm(), winRate, touched: true }));
  if (analysis.kind !== "ready") throw new Error("position is not ready");
  render(
    <SimulatorPanel
      analysis={analysis}
      tradesText={String(trades)}
      streakText="1"
      seedCounter={0}
      dispatch={vi.fn()}
      disabled={false}
      currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
      fmt={createFormatter(new Set(hidden), t("trade.learn.hidden"))}
      t={t}
    />,
  );
}
const numbers = (): string[] => Array.from(document.querySelectorAll("ul.trade-sim-stones > li.trade-tombstone")).map((li) => Array.from(li.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent ?? "").join(""));
const caption = (): Element | null => document.querySelector(".trade-sim-stones-caption");
function block(selector: string): Map<string, string> {
  const found = cssBlocks(css).filter((b) => b.media === null && b.selector === selector);
  expect(found.length, selector).toBe(1);
  return new Map(declarationsOf(found[0].body));
}
describe("Simulate numbered tombstones (Requirement 193)", () => {
  for (const language of ["en", "bn"] as const) {
    it(`numbers the stones 1 to 20 and shows the caption and "+1 more" for a streak of 21 (${language})`, () => {
      draw(language, "0", 21);
      expect(numbers()).toEqual(Array.from({ length: 20 }, (_, i) => String(i + 1)));
      expect(caption()?.textContent).toBe(translate(STATIC_CATALOGUES, "trade.sim.stones-caption", language));
      expect(document.querySelector(".trade-sim-stones-more")?.textContent).toBe(
        translate(STATIC_CATALOGUES, "trade.sim.stones-more", language).replace("{more}", "1"),
      );
    });
    it(`numbers a streak of 3 as 1, 2, 3 with no "more" text (${language})`, () => {
      draw(language, "0", 3);
      expect(numbers()).toEqual(["1", "2", "3"]);
      expect(document.querySelector(".trade-sim-stones-more")).toBeNull();
    });
  }
  it("keeps the list aria-hidden and the caption a span, not a paragraph", () => {
    draw("en", "0", 3);
    expect(document.querySelector("ul.trade-sim-stones")?.getAttribute("aria-hidden")).toBe("true");
    expect(caption()?.tagName).toBe("SPAN");
  });
  it("draws no stone, number or caption for a streak of 0", () => {
    draw("en", "100", 10);
    expect(numbers()).toEqual([]);
    expect(caption()).toBeNull();
  });
  it("draws no stone, number or caption while the streak number is hidden", () => {
    draw("en", "0", 25, ["25"]);
    expect(numbers()).toEqual([]);
    expect(caption()).toBeNull();
    expect(document.querySelector(".trade-sim-stones-more")).toBeNull();
  });
  it("sizes the stone at 3.75rem by 4.75rem, upright, wrapping, with the number on top of the sprite", () => {
    const stone = block(".trade-sim-stones .trade-tombstone");
    expect(stone.get("width")).toBe("3.75rem");
    expect(stone.get("height")).toBe("4.75rem");
    expect(stone.has("transform")).toBe(false);
    expect(stone.get("overflow-wrap")).toBe("anywhere");
    expect(stone.get("filter")).toContain("drop-shadow(");
    expect(block(".trade-sim-stones .trade-tombstone::before").get("z-index")).toBe("-1");
    expect(css).not.toMatch(/\.trade-sim-stones \.trade-tombstone:nth-child/);
    expect(block(".trade-sim-stones").get("flex-wrap")).toBe("wrap");
  });
  it("letters each stone with an aria-hidden RIP above the number, and draws no crack rule", () => {
    draw("en", "0", 3);
    const stones = Array.from(document.querySelectorAll("ul.trade-sim-stones > li.trade-tombstone"));
    expect(stones).toHaveLength(3);
    for (const li of stones) {
      const rip = li.querySelectorAll("span.trade-sim-stone-rip");
      expect(rip).toHaveLength(1);
      expect(rip[0].textContent).toBe("RIP");
      expect(rip[0].getAttribute("aria-hidden")).toBe("true");
      expect(li.hasAttribute("aria-label")).toBe(false);
    }
    const rule = block(".trade-sim-stones .trade-sim-stone-rip");
    expect(rule.get("position")).toBe("absolute");
    expect(rule.get("color")).toBe("#b4b7bd");
    // Hand-worked: the number is centred at 4.75rem / 2 = 2.375rem. The lettering runs from 1.125rem to 1.125 + 0.625 = 1.75rem, above it.
    expect(rule.get("top")).toBe("1.125rem");
    expect(rule.get("font-size")).toBe("0.625rem");
    const simRules = cssBlocks(css).filter((b) => b.selector.includes("trade-sim-stones"));
    for (const b of simRules) expect(b.selector + b.body).not.toMatch(/crack/i);
    expect(simRules.some((b) => /clip-path|polygon/.test(b.body))).toBe(false);
  });
  it("shows the caption as a block on its own line, wrapping at any width", () => {
    const rule = block(".trade-sim-stones-caption");
    expect(rule.get("display")).toBe("block");
    expect(rule.get("overflow-wrap")).toBe("anywhere");
  });
});
