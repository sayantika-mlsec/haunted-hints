// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import type { AccountBandPoint } from "../../apps/trade-checker/src/simulator/accounts";
import { LOWEST_LABEL_Y, layoutAccount, placeLabels } from "../../apps/trade-checker/ui/account-chart-layout";
import { AccountChart } from "../../apps/trade-checker/ui/account-chart";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { contrastRatio, cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

afterEach(cleanup);

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);

function draw(band: readonly AccountBandPoint[], symbol = "$", language: Language = "en"): void {
  render(
    <AccountChart
      band={band}
      account={1000}
      tradesPerRun={10}
      runCount={2000}
      netTargetProfit={200}
      netStopLoss={100}
      currencySymbol={symbol}
      fmt={createFormatter(new Set(), text("trade.learn.hidden", language))}
      t={(key) => text(key, language)}
    />,
  );
}
const label = (name: string): Element | null => document.querySelector(`svg text.trade-account-label-${name}`);

// Plot box: top 24, bottom 150, so y(value) = 150 - (value - min) / (max - min) x 126.
// Flat: the middle line stays at 1000. min 800, max 1200: y = 150 - 200 / 400 x 126 = 87 for start, middle and the line.
const FLAT: readonly AccountBandPoint[] = [
  { trade: 0, low: 1000, middle: 1000, high: 1000 },
  { trade: 10, low: 800, middle: 1000, high: 1200 },
];
// Rising: min 900, max 1300, span 400. Start 1000: y = 150 - 100 / 400 x 126 = 118.5. Middle end 1100: y = 150 - 200 / 400 x 126 = 87.
const RISING: readonly AccountBandPoint[] = [
  { trade: 0, low: 1000, middle: 1000, high: 1000 },
  { trade: 10, low: 900, middle: 1100, high: 1300 },
];
// Falling: min 700, max 1100, span 400. Start 1000: y = 150 - 300 / 400 x 126 = 55.5. Middle end 900: y = 150 - 200 / 400 x 126 = 87.
const FALLING: readonly AccountBandPoint[] = [
  { trade: 0, low: 1000, middle: 1000, high: 1000 },
  { trade: 10, low: 700, middle: 900, high: 1100 },
];
// Wiped out: min 0, max 1500, span 1500. The lowest value is zero, y = 150.
const WIPED: readonly AccountBandPoint[] = [
  { trade: 0, low: 1000, middle: 1000, high: 1000 },
  { trade: 10, low: 0, middle: 500, high: 1500 },
];

describe("placeLabels", () => {
  it("puts both labels above a flat middle line, clear of it and of each other", () => {
    // "Start $1000.00" is 14 characters x 6 = 84 wide: x 16 to 100. "Typical $1000.00" is 16 x 6 = 96: x 208 to 304.
    // Above the line at y 87: baseline 87 - 6 = 81, box 70 to 81.
    const layout = layoutAccount(FLAT, 1000, 10)!;
    const spots = placeLabels(layout, 14, 16);
    expect(spots.start).toEqual({ y: 81, left: 16, right: 100, top: 70, bottom: 81 });
    expect(spots.middle).toEqual({ y: 81, left: 208, right: 304, top: 70, bottom: 81 });
  });
  it("puts the start label below the dashed line and the typical label above its line end when the middle line rises", () => {
    // The middle line runs from y 118.5 to y 87, so it is above the dashed line over the label.
    // Above the dashed line the line would cross the label box, so the start label goes below: baseline 118.5 + 6 + 11 = 135.5.
    // The line over x 16 to 100 is between y 109.31 and 118.5, above the box top of 124.5, and 135.5 is inside the plot (150).
    const layout = layoutAccount(RISING, 1000, 10)!;
    const spots = placeLabels(layout, 14, 16);
    expect(spots.start.y).toBe(135.5);
    expect(spots.middle.y).toBe(81);
  });
  it("puts the start label above and the typical label below its line end when the middle line falls", () => {
    // The dashed line is at y 55.5 and the middle line ends lower, at y 87. Start: above, baseline 49.5.
    // Typical: the line end is below the dashed line, so below first: baseline 87 + 6 + 11 = 104, box 93 to 104.
    const layout = layoutAccount(FALLING, 1000, 10)!;
    const spots = placeLabels(layout, 14, 16);
    expect(spots.start.y).toBe(49.5);
    expect(spots.middle.y).toBe(104);
  });
  it("keeps every label box inside the drawing and off both lines for the three shapes", () => {
    for (const band of [FLAT, RISING, FALLING, WIPED]) {
      const layout = layoutAccount(band, 1000, 10)!;
      const spots = placeLabels(layout, 14, 16);
      for (const spot of [spots.start, spots.middle]) {
        expect(spot.top).toBeGreaterThanOrEqual(0);
        expect(spot.bottom).toBeLessThanOrEqual(150);
        expect(layout.startY < spot.top || layout.startY > spot.bottom).toBe(true);
      }
    }
  });
});

// Ends at zero partway through the run: account 1000, 10 trades. The middle line falls to 0 at trade 8 and stays there.
// min 0, max 1500, span 1500: y(value) = 150 - value / 1500 x 126. x(trade) = 16 + trade / 10 x 288.
// Trade 5: middle 600, x 160, y 150 - 50.4 = 99.6. Trade 8: middle 0, x 246.4, y 150. Trade 10: x 304, y 150.
// The dashed line is at y 150 - 1000 / 1500 x 126 = 66. The zero line is at y 150.
const ZERO_END: readonly AccountBandPoint[] = [
  { trade: 0, low: 1000, middle: 1000, high: 1000 },
  { trade: 5, low: 100, middle: 600, high: 1500 },
  { trade: 8, low: 0, middle: 0, high: 1200 },
  { trade: 10, low: 0, middle: 0, high: 1100 },
];

/** y of the middle line at x, by straight lines between the plotted points. */
function middleYAt(points: readonly { x: number; middle: number }[], x: number): number {
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]!;
    const b = points[i]!;
    if (x >= a.x && x <= b.x) return a.middle + ((b.middle - a.middle) * (x - a.x)) / (b.x - a.x);
  }
  return points[points.length - 1]!.middle;
}

describe("the end label when the middle line ends at zero partway through the run", () => {
  const layout = layoutAccount(ZERO_END, 1000, 10)!;
  const enChars = "Typical $1000.00".length;
  const bnChars = "সাধারণ $1000.00".length;
  it("has both spots blocked: above crosses the falling line, below is outside the plot", () => {
    // 16 characters x 6 = 96 wide: x 208 to 304. Above the line end: baseline 150 - 6 = 144, box 133 to 144.
    // The falling line is at y 150 - ... between (160, 99.6) and (246.4, 150): y(208) = 99.6 + 48 x 50.4 / 86.4 = 127.6
    // and y(217.3) = 133, so it crosses the box. Below: baseline 150 + 6 + 11 = 167, outside the plot (150).
    expect(middleYAt(layout.points, 208)).toBeCloseTo(127.6, 6);
    const spots = placeLabels(layout, 14, enChars);
    expect(spots.middle.y).not.toBe(144);
    expect(spots.middle.y).not.toBe(167);
  });
  it("moves up until the box clears the line: baseline 127 for the English length", () => {
    // The box must end above the line where it enters the box width, y 127.6 at x 208, so the first free baseline is 127.
    const spots = placeLabels(layout, 14, enChars);
    expect(spots.middle).toEqual({ y: 127, left: 208, right: 304, top: 116, bottom: 127 });
  });
  it("moves higher for the longer Bengali length, still ending at the right edge", () => {
    // 15 characters x 6 = 90 wide: x 214 to 304. y(214) = 99.6 + 54 x 50.4 / 86.4 = 131.1, so the first free baseline is 131.
    const spots = placeLabels(layout, 14, bnChars);
    expect(bnChars).toBe(15);
    expect(spots.middle).toEqual({ y: 131, left: 214, right: 304, top: 120, bottom: 131 });
    // A 20 character label is x 184 to 304. y(184) = 99.6 + 24 x 50.4 / 86.4 = 113.6, so the first free baseline is 113.
    expect(placeLabels(layout, 14, 20).middle.y).toBe(113);
  });
  it("stays clear of both lines, the zero line and the other labels, and inside the plot", () => {
    for (const chars of [enChars, bnChars, 20]) {
      const spots = placeLabels(layout, 14, chars, 5);
      const box = spots.middle;
      expect(box.bottom).toBeLessThan(150);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.right).toBe(304);
      // The dashed line (y 66) and the zero line (y 150) are not inside the box.
      expect(layout.startY < box.top || layout.startY > box.bottom).toBe(true);
      // Along the box width the middle line stays below the box (a larger y).
      for (let x = box.left; x <= box.right; x += 1) {
        expect(middleYAt(layout.points, x)).toBeGreaterThan(box.bottom);
      }
      // The start label ends before the typical label starts or sits on another row.
      const other = spots.start;
      expect(box.left > other.right || box.bottom < other.top || box.top > other.bottom).toBe(true);
    }
  });
  it("draws the label at that spot, right aligned, in both languages", () => {
    draw(ZERO_END);
    // "Typical $0.00" is 13 characters x 6 = 78 wide: x 226 to 304. y(226) = 99.6 + 66 x 50.4 / 86.4 = 138.1, so baseline 138.
    expect(label("middle")?.textContent).toBe("Typical $0.00");
    expect(label("middle")?.getAttribute("y")).toBe("138");
    expect(label("middle")?.getAttribute("x")).toBe("304");
    expect(label("lowest")?.textContent).toBe("$0.00");
    cleanup();
    draw(ZERO_END, "$", "bn");
    expect(label("middle")?.textContent).toBe("সাধারণ $0.00");
    // "সাধারণ $0.00" is 12 characters x 6 = 72 wide: x 232 to 304. y(232) = 99.6 + 72 x 50.4 / 86.4 = 141.6, so baseline 141.
    expect(label("middle")?.getAttribute("y")).toBe("141");
    expect(label("middle")?.getAttribute("x")).toBe("304");
  });
});

describe("account chart labels", () => {
  it("writes 'Start {amount}' and 'Typical {amount}' in English and Bengali", () => {
    draw(FLAT);
    expect(label("start")?.textContent).toBe("Start $1000.00");
    expect(label("middle")?.textContent).toBe("Typical $1000.00");
    cleanup();
    draw(FLAT, "$", "bn");
    expect(label("start")?.textContent).toBe("শুরু $1000.00");
    expect(label("middle")?.textContent).toBe("সাধারণ $1000.00");
  });
  it("places the labels at the spots of placeLabels", () => {
    draw(RISING);
    expect(label("start")?.getAttribute("y")).toBe("135.5");
    expect(label("middle")?.getAttribute("y")).toBe("81");
    expect(label("start")?.getAttribute("x")).toBe("16");
    expect(label("middle")?.getAttribute("x")).toBe("304");
  });
  it("labels the lowest value at the bottom of the plot, with no line while it is above zero", () => {
    draw(RISING);
    expect(label("lowest")?.textContent).toBe("$900.00");
    expect(label("lowest")?.getAttribute("y")).toBe(String(LOWEST_LABEL_Y));
    expect(LOWEST_LABEL_Y).toBe(160);
    expect(document.querySelector("svg .trade-account-zero-line")).toBeNull();
  });
  it("draws a thin line at the bottom of the plot, labelled with the zero amount, when the lowest value is zero", () => {
    draw(WIPED);
    const line = document.querySelector("svg line.trade-account-zero-line");
    expect(line?.getAttribute("y1")).toBe("150");
    expect(line?.getAttribute("y2")).toBe("150");
    expect(line?.getAttribute("x1")).toBe("16");
    expect(line?.getAttribute("x2")).toBe("304");
    expect(label("lowest")?.textContent).toBe("$0.00");
  });
  it("writes the zero amount in the profile currency", () => {
    draw(WIPED, "\u20B9");
    expect(label("lowest")?.textContent).toBe("\u20B90.00");
    cleanup();
    draw(WIPED, "$");
    expect(label("lowest")?.textContent).toBe("$0.00");
  });
  it("keeps the lowest label above the trade labels", () => {
    // The lowest label baseline is 160 and the trade labels are at 172, so 11px text does not touch.
    draw(WIPED);
    const trade = document.querySelector("svg text.trade-account-label-first");
    expect(Number(trade?.getAttribute("y")) - Number(label("lowest")?.getAttribute("y"))).toBeGreaterThanOrEqual(11);
  });
});

describe("account chart legend and summary look", () => {
  const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
  const blocks = cssBlocks(css);
  const rule = (selector: string): Map<string, string> => {
    const found = blocks.find((b) => b.selector === selector && b.media === null);
    if (found === undefined) throw new Error("no rule " + selector);
    return new Map(declarationsOf(found.body));
  };
  it("gives the swatches the look of the marks they stand for", () => {
    expect(rule(".trade-account-swatch-line").get("border-block-start")).toBe("2px solid var(--hh-color-primary)");
    expect(rule(".trade-account-middle").get("stroke")).toBe("var(--hh-color-primary)");
    expect(rule(".trade-account-swatch-band").get("background")).toBe("var(--hh-color-control-border)");
    expect(rule(".trade-account-band").get("fill")).toBe("var(--hh-color-control-border)");
  });
  it("wraps every line and sets no width that could scroll sideways", () => {
    for (const selector of [".trade-account-legend-line", ".trade-account-summary-line"]) {
      expect(rule(selector).get("overflow-wrap"), selector).toBe("anywhere");
    }
    expect(rule(".trade-account-swatch").get("flex")).toBe("none");
  });
  it("keeps 4.5 to 1 for the legend and summary text on the stage colour", () => {
    expect(contrastRatio("#b6a9cc", "#0b0813")).toBeGreaterThanOrEqual(4.5);
  });
  it("styles the zero line as a thin line", () => {
    expect(rule(".trade-account-zero-line").get("stroke-width")).toBe("1");
  });
});
