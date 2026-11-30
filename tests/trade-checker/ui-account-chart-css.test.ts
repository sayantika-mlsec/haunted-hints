import { describe, expect, it } from "vitest";
import { contrastRatio, cssBlocks, declarationsOf, readTextFile } from "../helpers/css";
import type { CssBlock } from "../helpers/css";

// Task 13.3, Requirements 154.10 to 154.14, 155 and 156: the CSS text of the Account_Chart, its placement beside the
// histogram and the text size of both charts. jsdom has no layout, so the CSS text and the sources are read.
// The look at 1440px, 400px and 360px, in English and Bengali, is a hand check for the user (task 8).
//
// Placement: two panels of at least 24rem and a gap of 1rem need 24 x 2 + 1 = 49rem = 784px of Card content.
// Text size on screen = font size x SVG width / viewBox width (320).
//   Stacked (content under 784px): SVG = content - 2 (border) - 36 (padding) = content - 38.
//   Side by side (784px or more): panel = (content - 16) / 2, SVG = panel - 38 = (content - 92) / 2.
//   400px window: content 318, SVG 280, F 11 (under 28rem): 11 x 280 / 320 = 9.625px.
//   1440px window: content 804.67, panel 394.33, SVG 356.33, F 10: 10 x 356.33 / 320 = 11.1px.
//   49rem: content 784, panel 384, SVG 346, F 10: 10 x 346 / 320 = 10.81px.
//   Just under 49rem: content 783, SVG 745, F 5.8 (40rem or more): 5.8 x 745 / 320 = 13.5px.
//   Widest side by side (window 1087px, shell 1023px, content 973px): panel 478.5, SVG 440.5: 10 x 440.5 / 320 = 13.77px.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const panelTsx = readTextFile("../../apps/trade-checker/ui/simulator-panel.tsx", import.meta.url);
const layoutTs = readTextFile("../../apps/trade-checker/ui/account-chart-layout.ts", import.meta.url);
const themeCss = readTextFile("../../skeleton/theme.css", import.meta.url);
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
const blocks = cssBlocks(css);
const flat = blocks.filter((b) => b.media === null && !b.selector.startsWith("@"));
const PX = 16;
const selectorsOf = (b: CssBlock): string[] => b.selector.split(",").map((s) => s.trim());

function declared(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of flat) {
    if (!selectorsOf(b).includes(selector)) continue;
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

/** The inner rules of every `@container (min-width: Nrem)` block, with N in px. */
function containerRules(): Array<{ from: number; rules: CssBlock[] }> {
  const out: Array<{ from: number; rules: CssBlock[] }> = [];
  for (const b of blocks) {
    const m = /^@container \(min-width: (\d+(?:\.\d+)?)rem\)$/.exec(b.selector);
    if (m !== null) out.push({ from: Number(m[1]) * PX, rules: cssBlocks(b.body) });
  }
  return out;
}

/** Font size in px of a class at a Card content width: its base rule, then each band that applies, in order. */
function fontSizeOf(selector: string, content: number): number {
  let size = Number.NaN;
  const base = declared(selector).get("font-size");
  if (base !== undefined) size = Number(base.replace("px", ""));
  for (const band of containerRules()) {
    if (content < band.from) continue;
    for (const rule of band.rules) {
      if (!selectorsOf(rule).includes(selector)) continue;
      const v = declarationsOf(rule.body).find(([p]) => p === "font-size")?.[1];
      if (v !== undefined) size = Number(v.replace("px", ""));
    }
  }
  return size;
}

const WIDTH = Number(/export const WIDTH = (\d+);/.exec(layoutTs)?.[1]);
/** The SVG width at a Card content width: the whole row, or half of it less the 1rem gap from 49rem, less border and padding. */
function svgWidth(content: number): number {
  const panel = content >= 49 * PX ? (content - PX) / 2 : content;
  return panel - 38;
}
const onScreen = (selector: string, content: number): number => (fontSizeOf(selector, content) * svgWidth(content)) / WIDTH;
const TEXT_CLASSES = [
  ".trade-histogram-tick",
  ".trade-histogram-axis",
  ".trade-histogram-note",
  ".trade-histogram-bad-label",
  ".trade-account-label",
];
// Card content width at each place the text must be 9.6px to 14px.
const PLACES: ReadonlyArray<[string, number]> = [
  ["1440px window", 804.67],
  ["400px window", 318],
  ["49rem", 49 * PX],
  ["just under 49rem", 783],
  ["widest side by side", 973],
];

describe("placement (Requirements 155.1, 155.2, 155.4, 155.5)", () => {
  it("is a flex row of two half-width panels with a 1rem gap from 49rem, and block flow below it", () => {
    expect(24 * 2 + 1).toBe(49);
    const band = containerRules().find((b) => b.rules.some((r) => selectorsOf(r).includes(".trade-sim-charts")));
    expect(band?.from).toBe(49 * PX);
    const wrapper = band?.rules.find((r) => selectorsOf(r).includes(".trade-sim-charts"));
    const row = new Map(declarationsOf(wrapper?.body ?? ""));
    expect(row.get("display")).toBe("flex");
    expect(row.get("gap")).toBe("1rem");
    const panels = band?.rules.find((r) => selectorsOf(r).includes(".trade-sim-charts > .trade-histogram"));
    expect(selectorsOf(panels as CssBlock)).toEqual([".trade-sim-charts > .trade-histogram", ".trade-sim-charts > .trade-account-panel"]);
    const half = new Map(declarationsOf(panels?.body ?? ""));
    expect(half.get("flex")).toBe("1 1 0");
    expect(half.get("min-width")).toBe("0");
    // Below 49rem the wrapper has no display rule of its own, so the two panels stack at the full width.
    expect(declared(".trade-sim-charts").has("display")).toBe(false);
  });

  it("reads the Card as the size container the query measures", () => {
    const card = flat.find((b) => selectorsOf(b).includes(".hh-shell__card") && declarationsOf(b.body).some(([p]) => p === "container-type"));
    expect(new Map(declarationsOf(card?.body ?? "")).get("container-type")).toBe("inline-size");
  });

  it("puts the histogram before the account panel in the markup, in one wrapper", () => {
    const wrapper = panelTsx.indexOf('<div className="trade-sim-charts">');
    const histogram = panelTsx.indexOf("<StreakHistogram");
    const chart = panelTsx.indexOf("<AccountChart");
    expect(wrapper).toBeGreaterThan(-1);
    expect(histogram).toBeGreaterThan(wrapper);
    expect(chart).toBeGreaterThan(histogram);
  });

  it("uses no order property and no reverse direction anywhere in the sheet", () => {
    expect(stripped).not.toMatch(/(^|[\s;{])order\s*:/);
    expect(stripped).not.toMatch(/-reverse/);
  });
});

describe("text size (Requirement 155.6)", () => {
  it("reads the drawing width of 320 from the geometry file", () => {
    expect(WIDTH).toBe(320);
  });

  it.each(TEXT_CLASSES)("keeps %s between 9.6px and 14px at every place", (selector) => {
    for (const [place, content] of PLACES) {
      const size = onScreen(selector, content);
      expect(size, `${selector} at ${place}: ${size}px`).toBeGreaterThanOrEqual(9.6);
      expect(size, `${selector} at ${place}: ${size}px`).toBeLessThanOrEqual(14);
    }
  });

  it("works the figures of the 1440px example", () => {
    expect(svgWidth(804.67)).toBeCloseTo(356.33, 2);
    expect(onScreen(".trade-account-label", 804.67)).toBeCloseTo(11.1, 1);
    expect(onScreen(".trade-histogram-bad-label", 318)).toBeCloseTo(9.625, 3);
    expect(onScreen(".trade-account-label", 784)).toBeCloseTo(10.81, 2);
  });
});

describe("look of the chart (Requirements 154.10 to 154.14)", () => {
  it("draws the band as a filled area, the middle value as a solid line and the start value as a dashed line", () => {
    expect(declared(".trade-account-band").get("fill")).toBe("var(--hh-color-control-border)");
    expect(declared(".trade-account-middle").get("fill")).toBe("none");
    expect(declared(".trade-account-middle").get("stroke")).toBe("var(--hh-color-primary)");
    expect(declared(".trade-account-middle").has("stroke-dasharray")).toBe(false);
    expect(declared(".trade-account-start-line").get("stroke-dasharray")).toBe("5 4");
    expect(declared(".trade-account-start-line").get("stroke")).toBe("var(--hh-color-correct)");
  });

  it("takes every colour of the chart rules from theme tokens, with no literal and no gradient", () => {
    const own = flat.filter((b) => selectorsOf(b).some((s) => /^\.trade-account-/.test(s)));
    expect(own.length).toBeGreaterThan(5);
    for (const b of own) {
      expect(b.body, b.selector).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb|hsl|gradient/);
    }
  });

  it("keeps 3 to 1 for the band and the lines and 4.5 to 1 for the text against the panel colour", () => {
    // Panel colour --hh-color-stage and the tokens, read from the two sheets.
    const token = (name: string): string => {
      const found = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6});`).exec(themeCss + css);
      if (found === null) throw new Error("no token " + name);
      return found[1];
    };
    const panel = token("--hh-color-stage");
    for (const name of ["--hh-color-control-border", "--hh-color-primary", "--hh-color-correct"]) {
      expect(contrastRatio(token(name), panel), name).toBeGreaterThanOrEqual(3);
    }
    for (const name of ["--hh-color-muted-text", "--hh-color-wrong-text"]) {
      expect(contrastRatio(token(name), panel), name).toBeGreaterThanOrEqual(4.5);
    }
    expect(declared(".trade-account-label").get("fill")).toBe("var(--hh-color-muted-text)");
    expect(declared(".trade-histogram-bad-label").get("fill")).toBe("var(--hh-color-wrong-text)");
  });

  it("holds no animation, transition or keyframes in the account rules", () => {
    const section = css.slice(css.indexOf("/* Account chart"), css.indexOf(".trade-account-hidden {") + 200);
    expect(section.length).toBeGreaterThan(100);
    expect(section).not.toMatch(/animation|transition|@keyframes/);
  });

  it("uses no trade-chart class name in the sheet rules or the sources of the chart", () => {
    const own = flat.filter((b) => selectorsOf(b).some((s) => /^\.trade-account-/.test(s)));
    for (const b of own) expect(b.selector).not.toMatch(/trade-chart-/);
    for (const file of ["account-chart.tsx", "account-chart-layout.ts"]) {
      expect(readTextFile("../../apps/trade-checker/ui/" + file, import.meta.url), file).not.toMatch(/trade-chart-/);
    }
  });
});
