// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { CURRENCY_KEY } from "../../apps/trade-checker/src/currency";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { MAX_STONES, SimulatorPanel } from "../../apps/trade-checker/ui/simulator-panel";

afterEach(cleanup);

const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

/**
 * Win rate 0% makes every trade a loss, so every run's longest streak equals the trades per run
 * and the median is that number. Win rate 100% makes every trade a win, so the median is 0.
 */
function draw(winRate: string, trades: number, hidden: readonly string[] = []): void {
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
      currencySymbol={text(CURRENCY_KEY[analysis.trade.profile])}
      fmt={createFormatter(new Set(hidden), text("trade.learn.hidden"))}
      t={text}
    />,
  );
}

const stones = (): number => document.querySelectorAll("ul.trade-sim-stones > li.trade-tombstone").length;
const verdict = (): string => document.querySelector(".trade-sim-verdict")?.textContent ?? "";
const more = (): string | null => document.querySelector(".trade-sim-stones-more")?.textContent ?? null;

describe("Simulate verdict and tombstones", () => {
  it("draws no stone for a streak of 0", () => {
    // 100% wins, 10 trades: no loss in any run, median 0.
    draw("100", 10);
    expect(verdict()).toBe("Longest losing streak in a typical run: 0. Trades in each run: 10.");
    expect(stones()).toBe(0);
    expect(more()).toBeNull();
  });

  it("draws one stone for a streak of 1 and the wording reads right", () => {
    // 0% wins, 1 trade: the one trade loses, median 1.
    draw("0", 1);
    expect(verdict()).toBe("Longest losing streak in a typical run: 1. Trades in each run: 1.");
    expect(stones()).toBe(1);
    expect(more()).toBeNull();
  });

  it("draws 20 stones for a streak of 20 and no more text", () => {
    // 0% wins, 20 trades: median 20 = MAX_STONES, so 20 drawn and 20 - 20 = 0 more.
    draw("0", 20);
    expect(MAX_STONES).toBe(20);
    expect(stones()).toBe(20);
    expect(more()).toBeNull();
  });

  it("draws 20 stones and '+1 more' for a streak of 21, and the verdict states 21", () => {
    // 0% wins, 21 trades: median 21; drawn min(21, 20) = 20; more 21 - 20 = 1.
    draw("0", 21);
    expect(verdict()).toContain(": 21.");
    expect(stones()).toBe(20);
    expect(more()).toBe("+1 more");
  });

  it("hides the stones from screen readers", () => {
    draw("0", 3);
    expect(document.querySelector("ul.trade-sim-stones")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("draws no stone and no more text while the streak number is hidden", () => {
    // 0% wins, 25 trades: median 25. "25" is hidden, so the verdict shows the label and the count cannot be read.
    draw("0", 25, ["25"]);
    expect(verdict()).toContain(text("trade.learn.hidden"));
    expect(stones()).toBe(0);
    expect(more()).toBeNull();
  });
});
