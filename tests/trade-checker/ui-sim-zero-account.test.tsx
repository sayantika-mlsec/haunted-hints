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

afterEach(cleanup);

const text = (key: string, language: Language): string => translate(STATIC_CATALOGUES, key, language);

/** The Simulate Card for the Starting_Example at 50 percent wins. `hidden` hides these formatted texts. */
function draw(language: Language, tradesText = "5", hidden: readonly string[] = []): void {
  const analysis = analyseTrade(toRaw({ ...initialForm(), winRate: "50", touched: true }));
  if (analysis.kind !== "ready") throw new Error("position is not ready");
  render(
    <SimulatorPanel
      analysis={analysis}
      tradesText={tradesText}
      streakText="1"
      seedCounter={0}
      dispatch={vi.fn()}
      disabled={false}
      currencySymbol={text(CURRENCY_KEY[analysis.trade.profile], language)}
      fmt={createFormatter(new Set(hidden), text("trade.learn.hidden", language))}
      t={(key) => text(key, language)}
    />,
  );
}

const sentences = (): Element[] => Array.from(document.querySelectorAll(".trade-sim-zero-account"));

describe("Zero-account sentence (Requirement 153)", () => {
  it("shows in English in the Card, outside the verdict box and outside .trade-sim-results", () => {
    draw("en");
    expect(sentences()).toHaveLength(1);
    const sentence = sentences()[0];
    expect(sentence.textContent).toBe("In this simulation, an account that reaches zero stops there.");
    expect(sentence.closest(".trade-sim-verdict-box")).toBeNull();
    expect(sentence.closest(".trade-sim-results")).toBeNull();
    expect(sentence.parentElement?.classList.contains("trade-sim")).toBe(true);
  });

  it("shows in Bengali with the Bengali key text", () => {
    draw("bn");
    expect(sentences()).toHaveLength(1);
    expect(sentences()[0].textContent).toBe(text("trade.sim.zero-account", "bn"));
    expect(sentences()[0].textContent).not.toBe(text("trade.sim.zero-account", "en"));
    expect(sentences()[0].closest(".trade-sim-verdict-box")).toBeNull();
  });

  it("sits with the assumption sentences, after the results block", () => {
    draw("en");
    const card = document.querySelector(".trade-sim");
    const children = Array.from(card?.children ?? []);
    const results = document.querySelector(".trade-sim-results");
    expect(children.indexOf(sentences()[0])).toBeGreaterThan(children.indexOf(results as Element));
  });

  it("stays visible while the figures are hidden, because it holds no number", () => {
    // The sentence has no placeholder and no digit, so no hidden figure text can change it.
    draw("en", "5", ["5", "1", "2000"]);
    expect(sentences()).toHaveLength(1);
    expect(sentences()[0].textContent).not.toMatch(/[0-9]/);
    expect(sentences()[0].textContent).toBe(text("trade.sim.zero-account", "en"));
  });

  it("shows only while the Card shows its results", () => {
    // Trades per run 0 is invalid, so the Card shows no results and no sentence.
    draw("en", "0");
    expect(document.querySelector(".trade-sim-results")).toBeNull();
    expect(sentences()).toHaveLength(0);
  });
});
