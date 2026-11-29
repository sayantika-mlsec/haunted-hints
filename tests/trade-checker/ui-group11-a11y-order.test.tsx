// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { readTextFile } from "../helpers/css";

// Task 11.14, Requirement 143 (criteria 3, 4, 5) and 141.1, 141.9: heading order, DOM order, aria-hidden,
// the chart name and list, and tabindex, in English and in Bengali. Stones are found as
// `.trade-verdict-card.trade-tombstone` followed by `ul.trade-tombstones > li`, never by a bare `.trade-tombstone`.
afterEach(cleanup);

const SOURCE_FILES: readonly string[] = [
  "assumptions-list.tsx",
  "break-even-panel.tsx",
  "charges-table.tsx",
  "checks-list.tsx",
  "details-button.tsx",
  "edge-panel.tsx",
  "fields.tsx",
  "learn-panel.tsx",
  "main.tsx",
  "market-toggle.tsx",
  "notes-panel.tsx",
  "outputs-panel.tsx",
  "position-inputs.tsx",
  "price-chart.tsx",
  "price-ladder.tsx",
  "settings-panel.tsx",
  "sim-footer.tsx",
  "sim-stage.tsx",
  "simulator-panel.tsx",
  "sliders.tsx",
  "stone-area.tsx",
  "streak-figures.tsx",
  "streak-histogram.tsx",
  "tabs.tsx",
  "tiles.tsx",
  "trade-app.tsx",
  "trade-footer.tsx",
  "verdict-card.tsx",
  "warnings-panel.tsx",
  "win-rate-field.tsx",
];

const text = (key: string, language: Language): string => translate(STATIC_CATALOGUES, key, language);

/** Renders the app on the Check tab with its example numbers. The example fires several warnings, so the Stone_Area shows. */
function mount(language: Language): void {
  render(<TradeApp applyTitle={vi.fn()} />);
  if (language === "bn") {
    const button = document.querySelector<HTMLElement>('.hh-language button[lang="bn"]');
    if (button === null) throw new Error("no language button");
    fireEvent.click(button);
  }
}

const shown = (el: Element): boolean => el.closest(".trade-tab-off") === null;
const precedes = (a: Element, b: Element): boolean => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
function pick(selector: string): Element {
  const found = document.querySelector(selector);
  if (found === null) throw new Error("missing " + selector);
  return found;
}

const CASES: ReadonlyArray<[string, Language]> = [
  ["English", "en"],
  ["Bengali", "bn"],
];

describe.each(CASES)("Check tab, %s", (_name, language) => {
  it("has one h1 and no skipped heading level", () => {
    mount(language);
    const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6")).filter(shown);
    const levels = headings.map((h) => Number(h.tagName.slice(1)));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i += 1) expect(levels[i], "heading " + String(i)).toBeLessThanOrEqual(levels[i - 1] + 1);
  });

  it("shows the tiles, price levels, checks, warnings and footer sections as h2, in this order", () => {
    mount(language);
    const keys = [
      "trade.tiles.title",
      "trade.ladder.title",
      "trade.checks.title",
      "trade.app.section.warnings",
      "trade.app.section.outputs",
      "trade.app.section.charges",
      "trade.app.section.break-even",
      "trade.app.section.edge",
    ];
    const h2s = Array.from(document.querySelectorAll("h2")).filter(shown);
    const found = keys.map((key) => {
      const matches = h2s.filter((h) => h.textContent === text(key, language));
      expect(matches, key).toHaveLength(1);
      return matches[0];
    });
    for (let i = 0; i + 1 < found.length; i += 1) expect(precedes(found[i], found[i + 1]), keys[i]).toBe(true);
  });

  it("keeps the DOM order Header, Stage, Verdict_Card, tiles, chart panel, checks panel, stone area, footer", () => {
    mount(language);
    const order = [
      ".hh-shell__header",
      ".hh-shell__stage",
      ".trade-verdict-card.trade-tombstone",
      ".trade-tiles",
      ".trade-chart-panel",
      ".trade-checks-panel",
      ".trade-stone-area",
      ".hh-shell__footer",
    ].map(pick);
    for (let i = 0; i + 1 < order.length; i += 1) expect(precedes(order[i], order[i + 1]), String(i)).toBe(true);
    // The card is the main warning and the list holds the others, so the list is never empty here.
    expect(document.querySelectorAll("ul.trade-tombstones > li").length).toBeGreaterThan(0);
  });

  it("uses no tabindex above 0", () => {
    mount(language);
    for (const element of Array.from(document.querySelectorAll("[tabindex]"))) {
      expect(Number(element.getAttribute("tabindex"))).toBeLessThanOrEqual(0);
    }
  });

  it("hides every decorative glyph, stone and chart ornament from assistive technology", () => {
    mount(language);
    const decorative = [
      ".trade-tombstone-mark",
      ".trade-stone-rip",
      ".trade-check-glyph",
      ".trade-field-symbol",
      ".trade-shape",
      ".trade-details-arrow",
      ".trade-market-active > span",
    ];
    for (const selector of decorative) {
      const found = Array.from(document.querySelectorAll(selector));
      expect(found.length, selector).toBeGreaterThan(0);
      for (const el of found) expect(el.getAttribute("aria-hidden"), selector).toBe("true");
    }
    // The chart drawing parts (bar, two coloured parts, four lines) are ornaments. The labels carry the figures.
    const ornaments = Array.from(document.querySelectorAll("svg.trade-chart-svg rect, svg.trade-chart-svg line"));
    expect(ornaments).toHaveLength(7);
    for (const el of ornaments) expect(el.getAttribute("aria-hidden"), el.getAttribute("class") ?? "").toBe("true");
  });

  it("names the chart and offers the list alternative", () => {
    mount(language);
    const svg = pick("svg.trade-chart-svg");
    expect(svg.getAttribute("role")).toBe("img");
    const name = svg.getAttribute("aria-label") ?? "";
    expect(name.length).toBeGreaterThan(10);
    expect(name).not.toMatch(/[{}]/);
    const button = Array.from(document.querySelectorAll("button")).filter(
      (b) => b.textContent?.startsWith(text("trade.chart.list-button", language)) === true,
    );
    expect(button).toHaveLength(1);
    expect(button[0].getAttribute("aria-expanded")).toBe("false");
    const block = document.getElementById(button[0].getAttribute("aria-controls") ?? "");
    expect(block).not.toBeNull();
    expect(block?.hasAttribute("hidden")).toBe(true);
    expect(block?.querySelector("ol.trade-ladder-list")).not.toBeNull();
  });

  it("shows no Bengali digit on the Check tab", () => {
    mount(language);
    for (const selector of [".hh-shell__stage", ".hh-shell__card", ".hh-shell__footer"]) {
      expect(pick(selector).textContent ?? "", selector).not.toMatch(/[\u09E6-\u09EF]/);
    }
  });
});

describe("Source files", () => {
  it("sets no tabIndex above 0 in the Trade checker UI sources", () => {
    for (const file of SOURCE_FILES) {
      const source = readTextFile("../../apps/trade-checker/ui/" + file, import.meta.url);
      expect(source, file).not.toMatch(/tabIndex=\{\s*[1-9]/);
    }
  });
});
