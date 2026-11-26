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

function tiles(hidden: readonly string[] = []): void {
  render(
    <StreakTiles
      summary={summarise(LIST)}
      netStopLoss={250.5}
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
    // Loss  = high x netStopLoss = 7 x 250.5 = 1753.5, shown with 2 decimals.
    // Share = loss / account x 100 = 1753.5 / 100000 x 100 = 1.7535, shown as 1.75.
    tiles();
    expect(document.querySelectorAll(".trade-sim-tiles > li.trade-sim-tile")).toHaveLength(4);
    expect(tileValue("median")).toBe("3");
    expect(tileValue("high")).toBe("7");
    expect(tileValue("loss")).toBe(`${SYMBOL}${displayNumber(1753.5, 2)}`);
    expect(tileValue("percent")).toBe(`${displayNumber(1.7535, 2)}%`);
  });

  it("gives each tile its title and explanatory line", () => {
    tiles();
    expect(tileText("median")).toContain("Typical streak");
    expect(tileText("median")).toContain("At least half of the runs stayed at or below this.");
    expect(tileText("high")).toContain("Bad-luck streak");
    expect(tileText("high")).toContain("At least 95 in every 100 runs stayed at or below this.");
    expect(tileText("loss")).toContain("Loss over a bad-luck streak");
    expect(tileText("loss")).toContain("A streak of 7, each loss taken at the stop, after costs.");
    expect(tileText("percent")).toContain("Same loss as a share of the account");
    expect(tileText("percent")).toContain("The loss divided by the account size.");
  });

  it("uses its own classes, not the Check tab tile classes", () => {
    tiles();
    expect(document.querySelector(".trade-tiles, .trade-tile")).toBeNull();
  });

  it("shows a hidden figure as the label alone, with no symbol or percent sign", () => {
    // Hide the loss "1753.50" and the share "1.75" the way a learning problem hides an answer.
    tiles([displayNumber(1753.5, 2), displayNumber(1.7535, 2)]);
    expect(tileValue("loss")).toBe(HIDDEN);
    expect(tileValue("percent")).toBe(HIDDEN);
    expect(tileValue("loss")).not.toContain(SYMBOL);
    expect(tileValue("percent")).not.toContain("%");
    expect(tileValue("median")).toBe("3");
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
    expect(at(tilesList)).toBeLessThan(at(histogram));
    expect(at(histogram)).toBeLessThan(at(results));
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

  it("works the tiles from the analysis: loss = high x netStopLoss", () => {
    // high = 5, so loss = 5 x netStopLoss.
    const analysis = draw();
    const loss = 5 * analysis.position.netStopLoss;
    expect(tileValue("loss")).toContain(displayNumber(loss, 2));
    expect(tileValue("percent")).toBe(`${displayNumber((loss / analysis.trade.account) * 100, 2)}%`);
  });

  it("hides the tile and line figures together with the verdict in learning mode", () => {
    draw(["5"]);
    expect(tileValue("median")).toBe(HIDDEN);
    expect(tileValue("high")).toBe(HIDDEN);
    expect(document.querySelector(".trade-sim-one-in-20")?.textContent).toContain(HIDDEN);
    expect(document.querySelector(".trade-sim-one-in-20")?.textContent).not.toMatch(/\d+ or more/);
  });
});
