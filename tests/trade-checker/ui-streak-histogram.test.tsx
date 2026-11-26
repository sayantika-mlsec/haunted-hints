// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { MAX_BARS, StreakHistogram, binStreaks } from "../../apps/trade-checker/ui/streak-histogram";

afterEach(cleanup);

const en = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const bn = (key: string): string => translate(STATIC_CATALOGUES, key, "bn");

function draw(list: readonly number[], hidden: readonly string[] = [], t = en): void {
  render(<StreakHistogram list={list} fmt={createFormatter(new Set(hidden), t("trade.learn.hidden"))} t={t} />);
}

const bars = (): Element[] => Array.from(document.querySelectorAll("svg rect.trade-histogram-bar"));
const ticks = (): string[] => Array.from(document.querySelectorAll("svg text.trade-histogram-tick")).map((n) => n.textContent ?? "");
const summary = (): string => document.querySelector(".trade-histogram-summary")?.textContent ?? "";
const note = (): string => document.querySelector("svg text.trade-histogram-note")?.textContent ?? "";
const heights = (): number[] => bars().map((bar) => Number(bar.getAttribute("height")));

// Short list: 6 runs. Lengths 2..5, one value per bar (4 <= 20).
// Counts per length 2, 3, 4, 5 are 2, 3, 0, 1. Most common: 3 (3 runs).
// Bar height = (130 - 30) x count / 3, so 66.67, 100, 0, 33.33. Median (nearest rank 3 of 6) = 3.
const SHORT = [2, 2, 3, 3, 3, 5];

// Wide list: lengths 5 to 89, span 89 - 5 + 1 = 85.
// 85 > 1 x 20, 85 > 2 x 20, 85 > 3 x 20, 85 > 4 x 20, and 85 <= 5 x 20, so each bar spans 5 lengths.
// Bars: ceil(85 / 5) = 17, starting 5, 10, ..., 85. Counts: 5, 5, 6 fall in 5-9 (3 runs); 40 in 40-44 (bar 7); 89 in 85-89 (bar 16).
// Labels (at most 6): 17 > 1 x 6 and 17 > 2 x 6, but 17 <= 3 x 6, so every 3rd bar is labelled.
// Bars 0, 3, 6, 9, 12, 15 start at 5, 20, 35, 50, 65, 80.
const WIDE = [5, 5, 6, 40, 89];

describe("binStreaks", () => {
  it("gives one bar per length for the short list", () => {
    expect(binStreaks(SHORT)).toEqual([
      { from: 2, to: 2, count: 2 },
      { from: 3, to: 3, count: 3 },
      { from: 4, to: 4, count: 0 },
      { from: 5, to: 5, count: 1 },
    ]);
  });

  it("groups the wide list into 17 bars of 5 lengths and clips the last to the largest value", () => {
    const bins = binStreaks(WIDE);
    expect(bins).toHaveLength(17);
    expect(bins[0]).toEqual({ from: 5, to: 9, count: 3 });
    expect(bins[7]).toEqual({ from: 40, to: 44, count: 1 });
    expect(bins[16]).toEqual({ from: 85, to: 89, count: 1 });
  });

  it("gives one bar for a list of equal values, and none for an empty list", () => {
    expect(binStreaks([4, 4, 4])).toEqual([{ from: 4, to: 4, count: 3 }]);
    expect(binStreaks([])).toEqual([]);
  });

  it("keeps every run in some bar and never exceeds the bar cap", () => {
    // 3 runs 0..1000 apart: span 1001 gives width 51 (51 x 20 = 1020 >= 1001), bars ceil(1001 / 51) = 20.
    for (const list of [[0, 1], [0, 19], [0, 20], [0, 21], [0, 1000, 500], [7, 7, 7, 8]]) {
      const bins = binStreaks(list);
      expect(bins.length).toBeLessThanOrEqual(MAX_BARS);
      expect(bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(list.length);
    }
    expect(binStreaks([0, 1000, 500])).toHaveLength(20);
  });
});

describe("StreakHistogram with a short list", () => {
  it("shows the title, an image role, an accessible name and the summary it points to", () => {
    draw(SHORT);
    expect(document.querySelector("h3")?.textContent).toBe("Longest losing streak per run");
    const svg = document.querySelector("svg");
    expect(svg?.getAttribute("role")).toBe("img");
    expect(svg?.getAttribute("aria-label")).toBe(
      "Bar chart of the longest losing streak in each of 6 simulated runs. Bar height is the number of runs. The text below summarises the data.",
    );
    expect(document.getElementById(svg?.getAttribute("aria-describedby") ?? "")?.textContent).toBe(summary());
  });

  it("draws four bars, tallest for length 3, and labels each length", () => {
    draw(SHORT);
    expect(bars()).toHaveLength(4);
    const [a, b, c, d] = heights();
    expect(a).toBeCloseTo(66.667, 2);
    expect(b).toBe(100);
    expect(c).toBe(0);
    expect(d).toBeCloseTo(33.333, 2);
    expect(ticks()).toEqual(["2", "3", "4", "5"]);
    // The most common bar is marked by a text label as well as by its colour class.
    expect(bars()[1].getAttribute("class")).toContain("trade-histogram-bar-top");
    expect(note()).toBe("3 is the most common: 3 runs");
  });

  it("states the same data in text", () => {
    draw(SHORT);
    expect(summary()).toBe(
      "6 simulated runs. The longest losing streak was between 2 and 5 trades. The most common length is 3 trades, in 3 runs.",
    );
  });

  it("writes Western digits only, in Bengali too", () => {
    draw(SHORT, [], bn);
    expect(document.body.textContent).not.toMatch(/[\u09E6-\u09EF]/);
    expect(summary()).toContain("6টি সিমুলেশন রান");
  });
});

describe("StreakHistogram with a wide list", () => {
  it("draws 17 grouped bars and labels every 3rd one with its range", () => {
    draw(WIDE);
    expect(bars()).toHaveLength(17);
    expect(ticks()).toEqual(["5-9", "20-24", "35-39", "50-54", "65-69", "80-84"]);
    expect(note()).toBe("5-9 is the most common: 3 runs");
    expect(summary()).toBe(
      "5 simulated runs. The longest losing streak was between 5 and 89 trades. The most common length is 5-9 trades, in 3 runs.",
    );
  });

  it("stays within the drawing box", () => {
    draw(WIDE);
    for (const bar of bars()) {
      const x = Number(bar.getAttribute("x"));
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + Number(bar.getAttribute("width"))).toBeLessThanOrEqual(320);
    }
  });
});

describe("StreakHistogram with one value", () => {
  it("draws one bar, one label and a single-value summary", () => {
    // Three runs, all with a longest streak of 4. One bar of 3 runs, so its height is the full 100.
    draw([4, 4, 4]);
    expect(bars()).toHaveLength(1);
    expect(heights()).toEqual([100]);
    expect(Number(bars()[0].getAttribute("width"))).toBe(40);
    expect(ticks()).toEqual(["4"]);
    expect(summary()).toBe("3 simulated runs. Every run had a longest losing streak of 4 trades.");
  });
});

describe("StreakHistogram in learning mode", () => {
  it("draws no bar, no count and no summary while the median is hidden", () => {
    // SHORT has median 3 (rank 3 of 6). "3" is hidden, so only the title and the hidden label show.
    draw(SHORT, ["3"]);
    expect(document.querySelector("svg")).toBeNull();
    expect(bars()).toHaveLength(0);
    expect(document.querySelector(".trade-histogram-summary")).toBeNull();
    expect(document.body.textContent).toBe("Longest losing streak per runHidden until you answer this step.");
  });

  it("sends every number through the formatter when the median is not hidden", () => {
    // "2" is hidden but the median 3 is not: the bars show, and every "2" is replaced by the hidden label.
    draw(SHORT, ["2"]);
    expect(bars()).toHaveLength(4);
    expect(ticks()[0]).toBe("Hidden until you answer this step.");
    expect(summary()).toContain("between Hidden until you answer this step. and 5");
  });
});

describe("StreakHistogram edge and style", () => {
  it("draws nothing for an empty list", () => {
    draw([]);
    expect(document.body.textContent).toBe("");
  });
});
