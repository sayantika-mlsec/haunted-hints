// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import { simulateAccounts } from "../../apps/trade-checker/src/simulator/accounts";
import type { ReadyAnalysis } from "../../apps/trade-checker/src/learn/run-entries";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { RUN_COUNT } from "../../apps/trade-checker/src/simulator/constants";
import { summarise } from "../../apps/trade-checker/src/simulator/figures";
import { HIGH_PERCENT, MEDIAN_PERCENT, valueAtPercent } from "../../apps/trade-checker/src/simulator/percentile";
import { seedFor } from "../../apps/trade-checker/src/simulator/seed";
import { winBasisPoints } from "../../apps/trade-checker/src/simulator/win-rate";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { SimulatorResults } from "../../apps/trade-checker/ui/simulator-panel";
import { StreakTiles } from "../../apps/trade-checker/ui/streak-figures";

// Every run has the same streak, so the streak tiles and the "1 in 20" line are fixed by the test.
// The drop tiles come from the real account simulation.
const streak = vi.hoisted(() => ({ value: 21 }));
vi.mock("../../apps/trade-checker/src/simulator/simulate", () => ({
  simulateStreaks: (_winBp: number, _trades: number, runs: number): number[] =>
    Array.from({ length: runs }, () => streak.value),
}));

afterEach(() => {
  cleanup();
  streak.value = 21;
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const HIDDEN = t("trade.learn.hidden");
const WIN_SIZE = 1000;
const LOSS_SIZE = 500;
const ACCOUNT = 10000;

const percentText = (value: number): string => fillTemplate(t("trade.sim.tile.percent.value"), { percent: displayNumber(value, 1) });
const tileValue = (name: string): string =>
  document.querySelector(`.trade-sim-tile-${name} .trade-sim-tile-value`)?.textContent ?? "";

function showResults(hidden: readonly string[] = []): void {
  const analysis = {
    position: { netStopLoss: LOSS_SIZE, netTargetProfit: WIN_SIZE },
    trade: { account: ACCOUNT },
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
      fmt={createFormatter(new Set(hidden), HIDDEN)}
      t={t}
      winRate={50}
    />,
  );
}

function tilesFrom(drops: readonly number[], hidden: readonly string[] = []): void {
  render(
    <StreakTiles
      summary={summarise([1, 2, 3])}
      drops={drops}
      netTargetProfit={WIN_SIZE}
      netStopLoss={LOSS_SIZE}
      account={ACCOUNT}
      currencySymbol="$"
      fmt={createFormatter(new Set(hidden), HIDDEN)}
      t={t}
    />,
  );
}

describe("Drop tiles (Requirement 151)", () => {
  it("shows the median and the 95th percentile of the drop list from the account simulation", () => {
    // Win rate 50 is 5000 basis points. Account 10000, win size 1000, loss size 500, 100 trades, 2000 runs, seed counter 0.
    // The drop list holds one deepest drop per run. The Typical deepest drop is its 50th nearest-rank percentile and the
    // Bad-luck drop its 95th. Each is written with 1 decimal and a percent sign.
    const { drops } = simulateAccounts(winBasisPoints(50), 100, RUN_COUNT, seedFor(0), ACCOUNT, WIN_SIZE, LOSS_SIZE);
    expect(drops).toHaveLength(RUN_COUNT);
    showResults();
    expect(tileValue("drop-typical")).toBe(percentText(valueAtPercent(drops, MEDIAN_PERCENT)));
    expect(tileValue("drop-bad")).toBe(percentText(valueAtPercent(drops, HIGH_PERCENT)));
  });

  it("works a small list by hand: 5 drops give a median of 20 and a bad-luck drop of 40", () => {
    // Drops 0, 10, 20, 30, 40 (sorted). Median rank = ceil(50 x 5 / 100) = ceil(2.5) = 3, the 3rd value is 20.
    // High rank = ceil(95 x 5 / 100) = ceil(4.75) = 5, the 5th value is 40.
    tilesFrom([40, 0, 30, 10, 20]);
    expect(tileValue("drop-typical")).toBe(percentText(20));
    expect(tileValue("drop-bad")).toBe(percentText(40));
    expect(tileValue("drop-typical")).toBe("20.0%");
    expect(tileValue("drop-bad")).toBe("40.0%");
  });

  it("lists four tiles in order, with the two loss tiles gone", () => {
    showResults();
    const names = Array.from(document.querySelectorAll(".trade-sim-tiles > li.trade-sim-tile")).map((li) => li.className);
    expect(names).toEqual([
      "trade-sim-tile trade-sim-tile-median",
      "trade-sim-tile trade-sim-tile-high",
      "trade-sim-tile trade-sim-tile-drop-typical",
      "trade-sim-tile trade-sim-tile-drop-bad",
    ]);
    expect(document.querySelector(".trade-sim-tile-loss, .trade-sim-tile-percent")).toBeNull();
    const text = document.querySelector(".trade-sim-tiles")?.textContent ?? "";
    expect(text).not.toContain("Loss over a bad-luck streak");
    expect(text).not.toContain("Same loss as a share of the account");
    expect(text).toContain("Typical deepest drop");
    expect(text).toContain("Bad-luck drop");
  });

  it("keeps the Streak_Loss_Line directly under the tiles, with its text and its condition", () => {
    // Streak 21, loss size 500, account 10000: loss 21 x 500 = 10500, 10500 / 10000 x 100 = 105 percent, above 100.
    showResults();
    const tiles = document.querySelector(".trade-sim-tiles");
    const line = document.querySelector(".trade-sim-streak-loss-line");
    expect(line?.textContent).toBe(fillTemplate(t("trade.sim.streak-loss-line"), { percent: displayNumber(105, 2) }));
    expect(tiles?.nextElementSibling).toBe(line);
  });

  it("shows no line at exactly 100 percent, as before", () => {
    // Streak 20 x 500 = 10000, 10000 / 10000 x 100 = 100 percent, not above 100.
    streak.value = 20;
    showResults();
    expect(document.querySelector(".trade-sim-streak-loss-line")).toBeNull();
  });

  it("hides both drop tiles when the win size or the loss size is hidden, and only then", () => {
    // Property 16 for the tiles: hidden exactly when at least one of the two flags is set.
    const flags: ReadonlyArray<[boolean, boolean]> = [
      [false, false],
      [true, false],
      [false, true],
      [true, true],
    ];
    for (const [winHidden, lossHidden] of flags) {
      cleanup();
      const hidden: string[] = [];
      if (winHidden) hidden.push(displayNumber(WIN_SIZE, 2));
      if (lossHidden) hidden.push(displayNumber(LOSS_SIZE, 2));
      tilesFrom([0, 10, 20, 30, 40], hidden);
      const expectHidden = winHidden || lossHidden;
      expect(tileValue("drop-typical")).toBe(expectHidden ? HIDDEN : "20.0%");
      expect(tileValue("drop-bad")).toBe(expectHidden ? HIDDEN : "40.0%");
      if (expectHidden) expect(document.querySelector(".trade-sim-tiles")?.textContent).not.toContain("%");
    }
  });
});
