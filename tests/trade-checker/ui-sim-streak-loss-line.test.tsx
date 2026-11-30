// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { streakLoss, streakLossPercent } from "../../apps/trade-checker/src/simulator/figures";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import type { ReadyAnalysis } from "../../apps/trade-checker/src/learn/run-entries";
import { SimulatorResults } from "../../apps/trade-checker/ui/simulator-panel";
import { showStreakLossLine } from "../../apps/trade-checker/ui/streak-loss-line";

// Every run has the same streak, so the median, the high and the longest streak are all this value.
// The bad-luck streak is therefore set by the test, and the boundary is hit exactly.
const streak = vi.hoisted(() => ({ value: 20 }));
vi.mock("../../apps/trade-checker/src/simulator/simulate", () => ({
  simulateStreaks: (_winBp: number, _trades: number, runs: number): number[] =>
    Array.from({ length: runs }, () => streak.value),
}));

afterEach(cleanup);

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

/*
 * Working: account 10000, net stop loss 500.
 *   streak 20: loss = 20 x 500 = 10000; 10000 / 10000 x 100 = 100 percent. Not above 100, so no line.
 *   streak 21: loss = 21 x 500 = 10500; 10500 / 10000 x 100 = 105 percent. Above 100, so the line, "105.00%".
 *   100.5 percent is above 100, so the line shows (a loss just above the account).
 *   Hidden: the formatter writes the hidden label for "105.00", so there is no line and no "105" anywhere.
 */
function show(value: number, hiddenTexts: readonly string[] = []): void {
  streak.value = value;
  // The account simulation needs a win size. 1000 gives drop figures with one decimal and a percent sign, such as "7.5%".
  // No such text can hold "105": a drop is at most 100, and one decimal puts a point after the whole part.
  const analysis = {
    position: { netStopLoss: 500, netTargetProfit: 1000 },
    trade: { account: 10000 },
  } as unknown as ReadyAnalysis;
  render(
    <SimulatorResults
      analysis={analysis}
      tradesText="100"
      streakText="5"
      seedCounter={0}
      dispatch={() => undefined}
      disabled={false}
      currencySymbol="$"
      fmt={createFormatter(new Set(hiddenTexts), t("trade.learn.hidden"))}
      t={t}
      winRate={50}
    />,
  );
}

const line = (): Element | null => document.querySelector(".trade-sim-streak-loss-line");

describe("Streak loss line boundary", () => {
  it("shows no line at exactly 100 percent (streak 20)", () => {
    expect(streakLossPercent(streakLoss(20, 500), 10000)).toBe(100);
    show(20);
    expect(line()).toBeNull();
  });

  it("shows the line at 105 percent (streak 21) with the 105.00 percent text", () => {
    expect(streakLossPercent(streakLoss(21, 500), 10000)).toBe(105);
    show(21);
    const expected = fillTemplate(t("trade.sim.streak-loss-line"), { percent: displayNumber(105, 2) });
    expect(line()?.textContent).toBe(expected);
    // The percent tile is gone, so the line is the one place that holds 105.00%.
    expect(document.querySelector(".trade-sim-tile-percent")).toBeNull();
  });

  it("decides on the unrounded percent", () => {
    expect(showStreakLossLine(100, false)).toBe(false);
    expect(showStreakLossLine(100.5, false)).toBe(true);
    expect(showStreakLossLine(100.004, false)).toBe(true);
    expect(showStreakLossLine(99.99, false)).toBe(false);
    expect(showStreakLossLine(105, true)).toBe(false);
  });

  it("shows no line and no number while the figure is hidden", () => {
    // The loss 10500.00 holds the digits 105, so the learning mode hides the loss figure as well.
    show(21, [displayNumber(105, 2), displayNumber(10500, 2)]);
    expect(line()).toBeNull();
    expect(document.body.textContent).not.toContain("105");
  });
});
