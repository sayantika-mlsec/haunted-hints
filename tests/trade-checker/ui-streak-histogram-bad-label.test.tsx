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
const label = (): Element | null => document.querySelector("svg text.trade-histogram-bad-label");
const attr = (selector: string, name: string): string | null => document.querySelector(selector)?.getAttribute(name) ?? null;

// Task 13.3, Requirement 156. Six runs with longest streaks 2, 2, 3, 3, 3, 5.
// Bad-luck streak = 95th percentile, nearest rank ceil(95 x 6 / 100) = ceil(5.7) = 6, the 6th sorted value, 5.
// Four bars (lengths 2 to 5, one each). Slot = (320 - 2 x 16) / 4 = 72, bar width = min(72 x 0.7 = 50.4, 40) = 40.
// First bar at or above 5 is the 4th, centred at 16 + 3 x 72 + 36 = 268. 268 is more than 3/4 of 320 = 240, so the anchor
// is "end" and x = 268 + 40 / 2 = 288. The label baseline is y = -6, in the band above the note line (y 16).
const SHORT = [2, 2, 3, 3, 3, 5];

describe("histogram bad-luck label (Requirement 156)", () => {
  it("writes '{streak}+: at least 1 run in 20' with the 95th-percentile streak", () => {
    draw(SHORT);
    expect(label()?.textContent).toBe("5+: at least 1 run in 20");
  });

  it("is an SVG text with its own class, not the note, tick or axis class, and the wrong text token", () => {
    draw(SHORT);
    const classes = label()?.getAttribute("class") ?? "";
    expect(classes).toBe("trade-histogram-bad-label trade-histogram-bad-label-end");
    expect(classes).not.toMatch(/trade-histogram-(note|tick|axis)/);
    const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
    const rule = /\n\.trade-histogram-bad-label \{([^}]*)\}/.exec(css);
    expect(rule?.[1]).toMatch(/fill:\s*var\(--hh-color-wrong-text\);/);
  });

  it("extends the viewBox upward: minimum y -24, width 320, height 200", () => {
    draw(SHORT);
    expect(attr("svg", "viewBox")).toBe("0 -24 320 200");
    // The bottom is still -24 + 200 = 176, the old height.
    expect(-24 + 200).toBe(176);
  });

  it("keeps every existing coordinate of the bars, the base line, the note, the ticks and the axis", () => {
    draw(SHORT);
    // Base line y 130 from x 16 to 304. Bar heights (130 - 30) x count / 3 = 66.67, 100, 0, 33.33, bar x = centre - 20.
    expect(attr("svg line.trade-histogram-base", "y1")).toBe("130");
    expect(attr("svg line.trade-histogram-base", "x1")).toBe("16");
    expect(attr("svg line.trade-histogram-base", "x2")).toBe("304");
    const bars = Array.from(document.querySelectorAll("svg rect.trade-histogram-bar"));
    expect(bars.map((bar) => Number(bar.getAttribute("x")))).toEqual([16 + 36 - 20, 16 + 108 - 20, 16 + 180 - 20, 16 + 252 - 20]);
    expect(bars.map((bar) => Number(bar.getAttribute("width")))).toEqual([40, 40, 40, 40]);
    // Every bar stands on the base line: y + height = 130 (the sum may differ from 130 in the last binary digit).
    bars.forEach((bar) => {
      expect(Number(bar.getAttribute("y")) + Number(bar.getAttribute("height"))).toBeCloseTo(130, 9);
    });
    // The most common bar is the 2nd (3 runs), centred at 16 + 72 + 36 = 124, so the note is in the middle band.
    expect(attr("svg text.trade-histogram-note", "y")).toBe("16");
    expect(attr("svg text.trade-histogram-note", "x")).toBe("124");
    const ticks = Array.from(document.querySelectorAll("svg text.trade-histogram-tick"));
    expect(ticks.map((tick) => tick.getAttribute("y"))).toEqual(["146", "146", "146", "146"]);
    expect(attr("svg text.trade-histogram-axis", "y")).toBe("168");
    expect(attr("svg text.trade-histogram-axis", "x")).toBe("160");
  });

  it("sits in the new band above the note line and above every bar", () => {
    draw(SHORT);
    // The note baseline is y 16 and the tallest bar starts at y 30. The label baseline -6 is inside -24 to 0, above both.
    expect(Number(label()?.getAttribute("y"))).toBe(-6);
    expect(Number(label()?.getAttribute("y"))).toBeLessThan(0);
    expect(-6).toBeLessThan(Number(attr("svg text.trade-histogram-note", "y")));
  });

  it("anchors at the first bar at or above the bad-luck streak, at the end of the width", () => {
    draw(SHORT);
    expect(label()?.getAttribute("x")).toBe("288");
    expect(label()?.getAttribute("class")).toContain("trade-histogram-bad-label-end");
  });

  it("anchors at the start for a bar in the first quarter of the width", () => {
    // 19 runs of 1 and one run of 10: sorted, the 19th is 1, so the bad-luck streak is 1. Ten bars (lengths 1 to 10),
    // slot 28.8, bar width min(20.16, 40) = 20.16. The first bar reaching 1 is the 1st, centred at 16 + 14.4 = 30.4,
    // which is under 80, so the anchor is "start" and x = 30.4 - 20.16 / 2 = 20.32.
    draw([...Array.from({ length: 19 }, () => 1), 10]);
    expect(label()?.getAttribute("class")).toContain("trade-histogram-bad-label-start");
    expect(Number(label()?.getAttribute("x"))).toBeCloseTo(20.32, 5);
    expect(label()?.textContent).toBe("1+: at least 1 run in 20");
  });

  it("anchors at the middle for a bar in the middle half of the width", () => {
    // Three runs of 4: one bar centred at 16 + 288 / 2 = 160, between 80 and 240, so the anchor is "middle" and x = 160.
    draw([4, 4, 4]);
    expect(label()?.getAttribute("class")).toContain("trade-histogram-bad-label-middle");
    expect(label()?.getAttribute("x")).toBe("160");
  });

  it("writes the Bengali text in Bengali, with Western digits", () => {
    draw(SHORT, [], bn);
    expect(label()?.textContent).toBe(bn("trade.histogram.bad-luck").replace("{streak}", "5"));
    expect(label()?.textContent).not.toMatch(/[\u09E6-\u09EF]/);
  });

  it("is hidden together with the bars in learning mode", () => {
    // 20 runs with streaks 1 to 20: median 10, so hiding "10" hides the whole histogram, label included.
    draw(Array.from({ length: 20 }, (_, i) => i + 1), ["10"]);
    expect(label()).toBeNull();
    expect(document.querySelector("svg")).toBeNull();
    expect(document.body.textContent).toBe(`${en("trade.histogram.title")}${en("trade.learn.hidden")}`);
  });
});
