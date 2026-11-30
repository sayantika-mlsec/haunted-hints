// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { CURRENCY_KEY } from "../../apps/trade-checker/src/currency";
import type { ReadyAnalysis } from "../../apps/trade-checker/src/learn/run-entries";
import { RUN_COUNT } from "../../apps/trade-checker/src/simulator/constants";
import { summarise } from "../../apps/trade-checker/src/simulator/figures";
import { seedFor } from "../../apps/trade-checker/src/simulator/seed";
import { simulateStreaks } from "../../apps/trade-checker/src/simulator/simulate";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { SimulatorPanel } from "../../apps/trade-checker/ui/simulator-panel";
import { OneInTwentyLine, StreakTiles } from "../../apps/trade-checker/ui/streak-figures";

afterEach(cleanup);

const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const HIDDEN = text("trade.learn.hidden");

/**
 * Twenty runs. Sorted: 1 x5, 2 x4, 3 x3, 4 x3, 5 x2, 6, 7, 9.
 * Median: rank ceil(50 x 20 / 100) = 10, the 10th value is 3.
 * High:   rank ceil(95 x 20 / 100) = 19, the 19th value is 7.
 */
const LIST: readonly number[] = [9, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 6, 7, 1, 2, 3, 4, 1, 2, 1];
const SYMBOL = "₹";

/**
 * The deepest drop of twenty runs, in percent. Sorted: 0 x3, 5 x3, 10 x2, 12.5, 15, 20 x2, 25 x2, 30 x2, 35, 37.5, 50, 100.
 * Typical drop: rank ceil(50 x 20 / 100) = 10, the 10th value is 15.
 * Bad-luck drop: rank ceil(95 x 20 / 100) = 19, the 19th value is 50.
 */
const DROPS: readonly number[] = [100, 5, 0, 15, 20, 0, 25, 10, 35, 5, 30, 12.5, 0, 50, 20, 37.5, 25, 10, 30, 5];
const WIN_SIZE = 400;
const LOSS_SIZE = 250.5;

function tiles(hidden: readonly string[] = []): void {
  render(
    <StreakTiles
      summary={summarise(LIST)}
      drops={DROPS}
      netTargetProfit={WIN_SIZE}
      netStopLoss={LOSS_SIZE}
      account={100000}
      currencySymbol={SYMBOL}
      fmt={createFormatter(new Set(hidden), HIDDEN)}
      t={text}
    />,
  );
}

const tileText = (name: string): string => document.querySelector(`.trade-sim-tile-${name}`)?.textContent ?? "";
const tileValue = (name: string): string =>
  document.querySelector(`.trade-sim-tile-${name} .trade-sim-tile-value`)?.textContent ?? "";

describe("Simulate streak tiles, from a fixed list", () => {
  it("shows the four tiles with the hand-worked figures", () => {
    // median 3, high 7 (see LIST).
    // Typical deepest drop = the 10th of the 20 sorted drops = 15, shown with 1 decimal as 15.0%.
    // Bad-luck drop = the 19th of the 20 sorted drops = 50, shown as 50.0% (see DROPS).
    tiles();
    expect(document.querySelectorAll(".trade-sim-tiles > li.trade-sim-tile")).toHaveLength(4);
    expect(tileValue("median")).toBe("3");
    expect(tileValue("high")).toBe("7");
    expect(tileValue("drop-typical")).toBe(`${displayNumber(15, 1)}%`);
    expect(tileValue("drop-bad")).toBe(`${displayNumber(50, 1)}%`);
    expect(document.querySelector(".trade-sim-tile-loss, .trade-sim-tile-percent")).toBeNull();
  });

  it("gives each tile its title and explanatory line", () => {
    tiles();
    expect(tileText("median")).toContain("Typical streak");
    expect(tileText("median")).toContain("At least half of the runs stayed at or below this.");
    expect(tileText("high")).toContain("Bad-luck streak");
    expect(tileText("high")).toContain("At least 95 in every 100 runs stayed at or below this.");
    expect(tileText("drop-typical")).toContain("Typical deepest drop");
    expect(tileText("drop-typical")).toContain("At least half of the runs fell no further than this, measured from a high point.");
    expect(tileText("drop-bad")).toContain("Bad-luck drop");
    expect(tileText("drop-bad")).toContain("At least 95 in every 100 runs fell no further than this.");
  });

  it("uses its own classes, not the Check tab tile classes", () => {
    tiles();
    expect(document.querySelector(".trade-tiles, .trade-tile")).toBeNull();
  });

  it("shows a hidden figure as the label alone, with no symbol or percent sign", () => {
    // Hide the win size "400.00" or the loss size "250.50" the way a learning problem hides an answer.
    // Either one hides both drop tiles, and the streak tiles are not touched.
    for (const hidden of [displayNumber(WIN_SIZE, 2), displayNumber(LOSS_SIZE, 2)]) {
      cleanup();
      tiles([hidden]);
      expect(tileValue("drop-typical")).toBe(HIDDEN);
      expect(tileValue("drop-bad")).toBe(HIDDEN);
      expect(tileValue("drop-typical")).not.toContain(SYMBOL);
      expect(tileValue("drop-bad")).not.toContain("%");
      expect(tileValue("median")).toBe("3");
    }
  });

  it("shows a hidden streak figure as the label alone", () => {
    tiles(["7"]);
    expect(tileValue("high")).toBe(HIDDEN);
    expect(tileValue("median")).toBe("3");
  });
});

describe("the '1 in 20' line", () => {
  const line = (hidden: readonly string[] = []): string => {
    render(
      <OneInTwentyLine
        summary={summarise(LIST)}
        fmt={createFormatter(new Set(hidden), HIDDEN)}
        t={text}
      />,
    );
    return document.querySelector(".trade-sim-one-in-20")?.textContent ?? "";
  };

  it("states N = high from the fixed list", () => {
    // high = 7 (see LIST).
    expect(line()).toBe("At least 1 run in 20 had a losing streak of 7 or more.");
  });

  it("passes N through the formatter", () => {
    expect(line(["7"])).toBe(`At least 1 run in 20 had a losing streak of ${HIDDEN} or more.`);
  });

  it("is true: at least 1 run in 20 reaches high, on the fixed list and on simulated lists", () => {
    // Fixed list: values >= 7 are 7 and 9, so 2 of 20 runs. 2 x 20 = 40 >= 20.
    const reached = (list: readonly number[]): number => {
      // summarise sorts a copy of the list, so call it once per list, not once per value.
      const { high } = summarise(list);
      return list.filter((value) => value >= high).length;
    };
    expect(reached(LIST)).toBe(2);
    const lists = [LIST, ...[0, 1, 4000, 5000, 5500, 9500, 10000].map((bp) => simulateStreaks(bp, 100, RUN_COUNT, seedFor(0)))];
    for (const list of lists) {
      expect(reached(list) * 20).toBeGreaterThanOrEqual(list.length);
    }
  });
});

describe("Simulate card layout", () => {
  function draw(hidden: readonly string[] = []): ReadyAnalysis {
    const analysis = analyseTrade(toRaw({ ...initialForm(), winRate: "0", touched: true }));
    if (analysis.kind !== "ready") throw new Error("position is not ready");
    render(
      <SimulatorPanel
        analysis={analysis}
        tradesText="5"
        streakText="1"
        seedCounter={0}
        dispatch={vi.fn()}
        disabled={false}
        currencySymbol={text(CURRENCY_KEY[analysis.trade.profile])}
        fmt={createFormatter(new Set(hidden), HIDDEN)}
        t={text}
      />,
    );
    return analysis;
  }

  it("reads verdict, line, tiles, histogram, then the result sentences, all new blocks outside .trade-sim-results", () => {
    // 0% wins, 5 trades: every run has streak 5, so median = high = 5.
    draw();
    const card = document.querySelector(".trade-sim");
    const results = document.querySelector(".trade-sim-results");
    const verdictBox = document.querySelector(".trade-sim-verdict-box");
    const tilesList = document.querySelector(".trade-sim-tiles");
    const histogram = document.querySelector(".trade-histogram");
    // Task 13.3: the histogram and the account panel share one wrapper, histogram first, so the Card's child is the wrapper.
    const charts = document.querySelector(".trade-sim-charts");
    const oneInTwenty = document.querySelector(".trade-sim-one-in-20");
    expect(card).not.toBeNull();
    expect(results).not.toBeNull();
    for (const block of [verdictBox, tilesList, histogram, oneInTwenty]) {
      expect(block).not.toBeNull();
      expect(results?.contains(block)).toBe(false);
    }
    const children = Array.from(card?.children ?? []);
    const at = (element: Element | null): number => children.indexOf(element as Element);
    expect(verdictBox?.contains(oneInTwenty)).toBe(true);
    expect(at(verdictBox)).toBeLessThan(at(tilesList));
    expect(at(tilesList)).toBeLessThan(at(charts));
    expect(at(charts)).toBeLessThan(at(results));
    // Inside the wrapper the histogram comes first and the account panel second.
    expect(charts?.children[0]).toBe(histogram);
    expect(charts?.children[1]?.classList.contains("trade-account-panel")).toBe(true);
    // Stones come before the line inside the verdict box.
    const stone = verdictBox?.querySelector(".trade-sim-stones");
    expect((stone?.compareDocumentPosition(oneInTwenty as Node) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The histogram is drawn from the same list: 2000 runs, all with streak 5.
    expect(document.querySelector(".trade-histogram-summary")?.textContent).toBe(
      `${displayNumber(RUN_COUNT, 0)} simulated runs. Every run had a longest losing streak of 5 trades.`,
    );
    expect(document.querySelector(".trade-sim-one-in-20")?.textContent).toBe(
      "At least 1 run in 20 had a losing streak of 5 or more.",
    );
  });

  it("works the drop tiles from the analysis: drop = 5 x netStopLoss / account x 100", () => {
    // 0% wins, 5 trades: every run loses all 5 trades at the stop, so every run falls from the account A to A - 5 x N.
    // The drop is 5 x N / A x 100 percent, or 100 percent once A - 5 x N is zero or less. All runs match, so both tiles match.
    const analysis = draw();
    const loss = 5 * analysis.position.netStopLoss;
    const drop = loss >= analysis.trade.account ? 100 : (loss / analysis.trade.account) * 100;
    expect(tileValue("drop-typical")).toBe(`${displayNumber(drop, 1)}%`);
    expect(tileValue("drop-bad")).toBe(`${displayNumber(drop, 1)}%`);
  });

  it("hides the tile and line figures together with the verdict in learning mode", () => {
    draw(["5"]);
    expect(tileValue("median")).toBe(HIDDEN);
    expect(tileValue("high")).toBe(HIDDEN);
    expect(document.querySelector(".trade-sim-one-in-20")?.textContent).toContain(HIDDEN);
    expect(document.querySelector(".trade-sim-one-in-20")?.textContent).not.toMatch(/\d+ or more/);
  });
});
