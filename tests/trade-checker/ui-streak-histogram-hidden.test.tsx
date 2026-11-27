// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { isHistogramHidden } from "../../apps/trade-checker/ui/histogram-hidden";
import { StreakHistogram } from "../../apps/trade-checker/ui/streak-histogram";

afterEach(cleanup);

const en = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

// Twenty runs with longest streaks 1, 2, ..., 20, one run each.
// Nearest rank: median = rank ceil(50 x 20 / 100) = 10, so value 10.
// 95th percentile = rank ceil(95 x 20 / 100) = 19, so value 19. Longest streak = 20.
// Span 20 - 1 + 1 = 20 <= 20, so there are 20 bars of one length each.
const LIST = Array.from({ length: 20 }, (_, index) => index + 1);

function draw(hidden: readonly string[]): void {
  render(<StreakHistogram list={LIST} fmt={createFormatter(new Set(hidden), en("trade.learn.hidden"))} t={en} />);
}

function expectNothingRevealed(): void {
  expect(document.querySelector("svg")).toBeNull();
  expect(document.querySelectorAll("rect")).toHaveLength(0);
  expect(document.querySelector(".trade-histogram-summary")).toBeNull();
  expect(document.body.textContent).toBe("Longest losing streak per runHidden until you answer this step.");
}

describe("isHistogramHidden", () => {
  it("is hidden when at least one flag is set and shown when none is", () => {
    // Any one of the three flags true gives true. All three false gives false.
    expect(isHistogramHidden({ median: true, high: false, longest: false })).toBe(true);
    expect(isHistogramHidden({ median: false, high: true, longest: false })).toBe(true);
    expect(isHistogramHidden({ median: false, high: false, longest: true })).toBe(true);
    expect(isHistogramHidden({ median: false, high: false, longest: false })).toBe(false);
  });
});

describe("StreakHistogram hides what it reveals", () => {
  it("hides bars, counts and summary while only the median (10) is hidden", () => {
    // Hidden text "10" matches the median 10 only. 19 and 20 are shown, yet the histogram hides.
    draw(["10"]);
    expectNothingRevealed();
  });

  it("hides bars, counts and summary while only the 95th percentile (19) is hidden", () => {
    // Hidden text "19" matches the 95th percentile 19 only. 10 and 20 are shown, yet the histogram hides.
    draw(["19"]);
    expectNothingRevealed();
  });

  it("hides bars, counts and summary while only the longest streak (20) is hidden", () => {
    // Hidden text "20" matches the longest streak 20 only. 10 and 19 are shown, yet the histogram hides.
    draw(["20"]);
    expectNothingRevealed();
  });

  it("shows 20 bars and the summary while none of 10, 19 and 20 is hidden", () => {
    // Hidden text "7" matches none of the three figures, so the bars show: 20 bars of one run each.
    draw(["7"]);
    expect(document.querySelectorAll("svg rect.trade-histogram-bar")).toHaveLength(20);
    expect(document.querySelector(".trade-histogram-summary")).not.toBeNull();
  });
});
