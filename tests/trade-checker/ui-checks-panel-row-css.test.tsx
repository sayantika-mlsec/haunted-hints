// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { ChecksList } from "../../apps/trade-checker/ui/checks-list";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { WARNING_IDS } from "../../apps/trade-checker/src/trade-types";
import type { WarningResult } from "../../apps/trade-checker/src/warnings";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 139: the Checks_Panel beside the chart.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const fmt = createFormatter(new Set(), "");

afterEach(cleanup);

/** The merged declarations of every base (no media) block whose selector list holds `selector`. */
function declared(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const block of cssBlocks(css)) {
    if (block.media !== null) continue;
    if (!block.selector.split(",").map((s) => s.trim()).includes(selector)) continue;
    for (const [prop, value] of declarationsOf(block.body)) out.set(prop, value);
  }
  return out;
}

const warnings: readonly WarningResult[] = [
  { id: "risk-of-account", fired: true, observed: 3, threshold: 2 },
  { id: "cost-of-target-profit", fired: false, observed: 7, threshold: 20 },
  { id: "reward-multiple", fired: false, observed: 3, threshold: 2 },
  { id: "size-of-account", fired: false, observed: 30, threshold: 50 },
  { id: "cost-of-risk", fired: true, observed: 30, threshold: 25 },
];

/** WCAG 2.x relative luminance of #rrggbb. */
function luminance(hex: string): number {
  const channel = (start: number): number => {
    const c = parseInt(hex.slice(start, start + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}
function contrast(a: string, b: string): number {
  const [hi, lo] = luminance(a) >= luminance(b) ? [luminance(a), luminance(b)] : [luminance(b), luminance(a)];
  return (hi + 0.05) / (lo + 0.05);
}

describe("Checks_Panel rows (Requirement 139.3 to 139.6)", () => {
  it("keeps the class string and the textContent of each row", () => {
    render(<ChecksList warnings={warnings} fmt={fmt} t={t} />);
    const classes = Array.from(document.querySelectorAll("li")).map((el) => el.className);
    expect(classes).toEqual(WARNING_IDS.map((id) => `trade-check trade-check-${id}`));
    expect(document.querySelector(".trade-check-size-of-account")?.textContent).toBe("Position size 30.00% at most 50.00% Pass");
    expect(document.querySelector(".trade-check-risk-of-account")?.textContent).toMatch(/ Fail$/);
  });

  it("has one empty aria-hidden glyph, and the word in a visually hidden element", () => {
    render(<ChecksList warnings={warnings} fmt={fmt} t={t} />);
    for (const row of Array.from(document.querySelectorAll(".trade-check"))) {
      const glyphs = row.querySelectorAll(".trade-check-glyph");
      expect(glyphs).toHaveLength(1);
      expect(glyphs[0]?.textContent).toBe("");
      expect(glyphs[0]?.getAttribute("aria-hidden")).toBe("true");
      const word = row.querySelector(".trade-check-mark > .trade-visually-hidden");
      expect(word).not.toBeNull();
      expect(["Pass", "Fail"]).toContain(word?.textContent);
    }
  });

  it("hides the word by a clip rule and not by display: none", () => {
    const hidden = declared(".trade-visually-hidden");
    expect(hidden.get("clip")).toBe("rect(0 0 0 0)");
    expect(hidden.get("clip-path")).toBe("inset(50%)");
    expect(hidden.get("width")).toBe("1px");
    expect(hidden.get("height")).toBe("1px");
    expect(hidden.has("display")).toBe(false);
    expect(css).not.toMatch(/\.trade-visually-hidden[^{]*\{[^}]*display:\s*none/);
  });

  it("makes the panel, the row grid and the mark as the requirement states", () => {
    const panel = declared(".trade-checks-panel");
    expect(panel.get("border-radius")).toBe("1rem");
    expect(panel.get("background")).toBe("var(--hh-color-surface)");
    expect(panel.get("border")).toBe("var(--hh-border-thin) solid var(--hh-color-panel-border)");
    expect(panel.get("padding")).toBe("1.125rem");
    expect(panel.get("gap")).toBe("0.625rem");
    expect(panel.get("display")).toBe("flex");
    expect(panel.get("flex-direction")).toBe("column");
    expect(declared(".trade-checks-title").get("font-size")).toBe("0.8125rem");
    expect(declared(".trade-checks-list").get("--hh-checks-columns")).toBe("auto minmax(0, 1fr) max-content max-content");
    expect(declared(".trade-check > .trade-check-mark").get("display")).toBe("contents");
    expect(declared(".trade-check > .trade-check-mark > .trade-check-glyph").get("grid-column")).toBe("1");
    expect(declared(".trade-check > .trade-check-name").get("grid-column")).toBe("2");
    expect(declared(".trade-check > .trade-check-value").get("grid-column")).toBe("3");
    expect(declared(".trade-check > .trade-check-limit").get("grid-column")).toBe("4");
    expect(declared(".trade-check > .trade-check-value").get("white-space")).toBe("nowrap");
  });

  it("colours a Fail row with the primary token and a Pass row with the correct token", () => {
    expect(declared(".trade-check-mark.trade-check-fail").get("color")).toBe("var(--hh-color-primary)");
    expect(declared(".trade-check-mark.trade-check-pass").get("color")).toBe("var(--hh-color-correct)");
    expect(css).toMatch(
      /\.trade-check:has\(> \.trade-check-mark\.trade-check-fail\) > \.trade-check-name\s*\{\s*color:\s*var\(--hh-color-primary\)/,
    );
    expect(css).toMatch(
      /\.trade-check:has\(> \.trade-check-mark\.trade-check-pass\) > \.trade-check-name\s*\{\s*color:\s*var\(--hh-color-correct\)/,
    );
  });

  // Hand-worked (WCAG 2.x), #1c1530: R 28/255 = 0.1098 -> 0.01161, G 21/255 = 0.0824 -> 0.00751, B 48/255 = 0.1882 -> 0.0295;
  // L = 0.2126 x 0.01161 + 0.7152 x 0.00751 + 0.0722 x 0.0295 = 0.00997.
  // #ff9a3c: R 1.0, G 154/255 = 0.6039 -> 0.323, B 60/255 = 0.2353 -> 0.0452; L = 0.2126 + 0.2310 + 0.0033 = 0.4469.
  //   ratio = (0.4469 + 0.05) / (0.00997 + 0.05) = 0.4969 / 0.05997 = 8.29.
  // #7ee0b5: R 126/255 -> 0.2087, G 224/255 -> 0.7455, B 181/255 -> 0.462; L = 0.0444 + 0.5332 + 0.0334 = 0.611.
  //   ratio = 0.661 / 0.05997 = 11.0. Both are at least 4.5.
  it("keeps 4.5 to 1 for the two row colours on the panel background", () => {
    expect(contrast("#ff9a3c", "#1c1530")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#7ee0b5", "#1c1530")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ff9a3c", "#1c1530")).toBeCloseTo(8.29, 1);
    expect(contrast("#7ee0b5", "#1c1530")).toBeCloseTo(11.0, 0);
    // The tokens hold those hex values.
    expect(css).toMatch(/--hh-color-primary:\s*#ff9a3c/);
    expect(readTextFile("../../skeleton/theme.css", import.meta.url)).toMatch(/--hh-color-correct:\s*#7ee0b5/);
  });
});

describe("Chart row (Requirement 139.1)", () => {
  it("is a wrapping flex row with a 1.25rem gap, and no order or reverse", () => {
    const row = declared(".trade-chart-row");
    expect(row.get("display")).toBe("flex");
    expect(row.get("flex-wrap")).toBe("wrap");
    expect(row.get("gap")).toBe("1.25rem");
    expect(css).not.toMatch(/(^|[;{\s])order\s*:|-reverse/);
  });

  // Hand-worked at the 16px root: 18.75rem = 300px, 16.25rem = 260px, 1.25rem gap = 20px.
  // 300 + 260 + 20 = 580px, so the two panels wrap under each other in a Card narrower than 580px.
  it("gives the chart panel 300px and the checks panel 260px as flex bases, both able to shrink", () => {
    const chart = declared(".trade-chart-panel");
    const checks = declared(".trade-checks-panel");
    expect(chart.get("flex")).toBe("1 1 18.75rem");
    expect(checks.get("flex")).toBe("1 1 16.25rem");
    expect(chart.get("min-width")).toBe("0");
    expect(checks.get("min-width")).toBe("0");
    expect(18.75 * 16 + 16.25 * 16 + 1.25 * 16).toBe(580);
  });

  it("has no checks block in a max-width media query any more", () => {
    expect(cssBlocks(css).filter((b) => b.media !== null && /^\.trade-check/.test(b.selector))).toEqual([]);
  });

  it("holds the chart panel, then the checks panel, and the old wrapper is not in the markup", () => {
    render(createElement(TradeApp, { applyTitle: vi.fn() }));
    const row = document.querySelector("div.trade-chart-row");
    expect(row).not.toBeNull();
    expect(Array.from(row?.children ?? []).map((el) => el.className)).toEqual(["trade-chart-panel", "trade-checks-panel"]);
    expect(document.querySelector(".trade-ladder-checks")).toBeNull();
  });
});
