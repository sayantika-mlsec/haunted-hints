// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { StreakHistogram } from "../../apps/trade-checker/ui/streak-histogram";
import { readTextFile } from "../helpers/css";

afterEach(cleanup);

const en = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const bn = (key: string): string => translate(STATIC_CATALOGUES, key, "bn");
function draw(list: readonly number[], hidden: readonly string[] = [], t = en): void {
  render(<StreakHistogram list={list} fmt={createFormatter(new Set(hidden), t("trade.learn.hidden"))} t={t} />);
}
const legend = (): string[] =>
  Array.from(document.querySelectorAll(".trade-histogram-legend .trade-histogram-legend-line")).map((n) => n.textContent ?? "");
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const rule = (selector: string): string => new RegExp(`\\n${selector.replace(/\./g, "\\.")} \\{([^}]*)\\}`).exec(css)?.[1] ?? "";

// Six runs with longest streaks 2, 2, 3, 3, 3, 5.
// Bad-luck streak = 95th percentile, nearest rank ceil(95 x 6 / 100) = ceil(5.7) = 6, the 6th sorted value, 5.
// The most common length is 3, in 3 runs.
const SHORT = [2, 2, 3, 3, 3, 5];

describe("histogram legend lines above the chart", () => {
  it("writes the two lines with the label, the count and the 95th-percentile streak", () => {
    draw(SHORT);
    expect(legend()).toEqual(["Most common: 3 trades, in 3 runs", "Red: 5 or more, in at least 1 run in 20"]);
  });
  it("writes the Bengali lines with Western digits", () => {
    draw(SHORT, [], bn);
    expect(legend()).toEqual(["সবচেয়ে বেশি: 3 ট্রেড, 3টি রানে", "লাল: 5 বা তার বেশি, প্রতি 20টি রানের অন্তত 1টিতে"]);
    expect(document.body.textContent).not.toMatch(/[\u09E6-\u09EF]/);
  });
  it("puts the legend before the chart and leaves no floating text label in the SVG", () => {
    draw(SHORT);
    const legendBox = document.querySelector(".trade-histogram-legend");
    const svg = document.querySelector("svg");
    expect((legendBox?.compareDocumentPosition(svg as Node) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(svg?.querySelector("text.trade-histogram-note")).toBeNull();
    expect(svg?.querySelector("text.trade-histogram-bad-label")).toBeNull();
    const classes = Array.from(svg?.querySelectorAll("text") ?? []).map((n) => n.getAttribute("class"));
    expect(classes.every((c) => c === "trade-histogram-tick" || c === "trade-histogram-axis")).toBe(true);
  });
  it("gives each line a small square in the colour of its bar", () => {
    draw(SHORT);
    const swatches = Array.from(document.querySelectorAll(".trade-histogram-legend-line > .trade-histogram-swatch"));
    expect(swatches.map((s) => s.getAttribute("class"))).toEqual([
      "trade-histogram-swatch trade-histogram-swatch-top",
      "trade-histogram-swatch trade-histogram-swatch-bad",
    ]);
    // The squares use the same fills as the bars they stand for.
    expect(rule(".trade-histogram-swatch-top")).toContain("background: var(--hh-color-primary);");
    expect(rule(".trade-histogram-bar-top")).toContain("fill: var(--hh-color-primary);");
    expect(rule(".trade-histogram-swatch-bad")).toContain("background: var(--hh-color-wrong);");
    expect(rule(".trade-histogram-bar-bad")).toContain("fill: var(--hh-color-wrong);");
    expect(rule(".trade-histogram-swatch")).toMatch(/inline-size: 0\.75rem;/);
  });
  it("wraps long text and stays inside the box", () => {
    expect(rule(".trade-histogram-legend-line")).toContain("overflow-wrap: anywhere;");
    expect(rule(".trade-histogram-summary-line")).toContain("overflow-wrap: anywhere;");
  });
  it("is hidden together with the bars in learning mode", () => {
    // 20 runs with streaks 1 to 20: median 10, so hiding "10" hides the whole histogram, legend included.
    draw(Array.from({ length: 20 }, (_, i) => i + 1), ["10"]);
    expect(legend()).toEqual([]);
    expect(document.querySelector("svg")).toBeNull();
    expect(document.body.textContent).toBe(`${en("trade.histogram.title")}${en("trade.learn.hidden")}`);
  });
});

describe("histogram summary lines", () => {
  const lines = (): string[] =>
    Array.from(document.querySelectorAll(".trade-histogram-summary .trade-histogram-summary-line")).map((n) => n.textContent ?? "");
  it("is two lines, linked to the SVG by aria-describedby", () => {
    draw(SHORT);
    const svg = document.querySelector("svg");
    const target = document.getElementById(svg?.getAttribute("aria-describedby") ?? "");
    expect(target?.classList.contains("trade-histogram-summary")).toBe(true);
    expect(lines()).toEqual(["Runs: 6", "From 2 to 5 trades"]);
  });
  it("says 'Every run' when all runs are equal", () => {
    draw([4, 4, 4]);
    expect(lines()).toEqual(["Runs: 3", "Every run: 4 trades"]);
  });
  it("writes both lines in Bengali, with Western digits", () => {
    draw(SHORT, [], bn);
    expect(lines()).toEqual(["রান: 6", "সবচেয়ে কম 2, সবচেয়ে বেশি 5 ট্রেড"]);
  });
  it("writes the equal-runs line in Bengali", () => {
    draw([4, 4, 4], [], bn);
    expect(lines()[1]).toBe("প্রতিটি রানে: 4 ট্রেড");
  });
});
