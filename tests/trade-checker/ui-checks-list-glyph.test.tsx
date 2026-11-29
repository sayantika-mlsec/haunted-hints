// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { ChecksList } from "../../apps/trade-checker/ui/checks-list";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { WARNING_IDS } from "../../apps/trade-checker/src/trade-types";
import type { WarningResult } from "../../apps/trade-checker/src/warnings";
import { cssBlocks, declarationsOf } from "../helpers/css";

afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const fmt = createFormatter(new Set(), "");

const warnings: readonly WarningResult[] = [
  { id: "risk-of-account", fired: true, observed: 3, threshold: 2 },
  { id: "cost-of-target-profit", fired: true, observed: 30, threshold: 20 },
  { id: "reward-multiple", fired: true, observed: 1.5, threshold: 2 },
  { id: "size-of-account", fired: false, observed: 30, threshold: 50 },
  { id: "cost-of-risk", fired: false, observed: 12, threshold: 25 },
];

const css = readFileSync("apps/trade-checker/ui/trade-checker.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const escapeSelector = (selector: string): string => selector.replace(/[.*+?^${}()|[\]\\>]/g, "\\$&");
const rule = (selector: string, source: string = css): string => {
  const match = new RegExp(`(?:^|[{}])\\s*${escapeSelector(selector)}\\s*\\{([^}]*)\\}`).exec(source);
  return match?.[1] ?? "";
};

describe("Checks list glyph", () => {
  it("gives each row one empty aria-hidden glyph span inside the mark", () => {
    render(<ChecksList warnings={warnings} fmt={fmt} t={t} />);
    const rows = document.querySelectorAll(".trade-check");
    expect(rows).toHaveLength(5);
    for (const el of Array.from(rows)) {
      const glyphs = el.querySelectorAll(".trade-check-glyph");
      expect(glyphs).toHaveLength(1);
      expect(glyphs[0]?.textContent).toBe("");
      expect(glyphs[0]?.childElementCount).toBe(0);
      expect(glyphs[0]?.getAttribute("aria-hidden")).toBe("true");
      expect(glyphs[0]?.parentElement?.classList.contains("trade-check-mark")).toBe(true);
    }
  });

  it("keeps the visible mark text, the row text and the class string", () => {
    render(<ChecksList warnings={warnings} fmt={fmt} t={t} />);
    const size = document.querySelector(".trade-check-size-of-account");
    expect(size?.textContent).toBe("Position size 30.00% / 50.00% Pass");
    expect(size?.querySelector(".trade-check-mark")?.textContent).toBe("Pass");
    expect(document.querySelector(".trade-check-risk-of-account .trade-check-mark")?.textContent).toBe("Fail");
    const classes = Array.from(document.querySelectorAll("li")).map((el) => el.className);
    expect(classes).toEqual(WARNING_IDS.map((id) => `trade-check trade-check-${id}`));
  });

  it("gives no other element a class that starts trade-check-name", () => {
    render(<ChecksList warnings={warnings} fmt={fmt} t={t} />);
    const named = Array.from(document.querySelectorAll("[class*='trade-check-name']"));
    expect(named).toHaveLength(5);
    for (const el of named) expect(el.className).toBe("trade-check-name");
  });
});

describe("Checks list CSS", () => {
  // Hand-worked: the list has three tracks, name (free width), "value / limit" and mark (content-sized).
  // "Position size 30.00% / 50.00% Pass" lands in tracks 1, 2 and 3 on every row, because each row is a subgrid.
  it("uses one column template for every row, with only the name track flexible", () => {
    const list = rule(".trade-checks-list");
    expect(list).toMatch(/--hh-checks-columns:\s*minmax\(0,\s*1fr\) max-content max-content\s*;/);
    expect(list).toMatch(/grid-template-columns:\s*var\(--hh-checks-columns\)/);
    expect(list).not.toMatch(/\d(rem|px|em|%)/);
    const row = rule(".trade-check");
    expect(row).toMatch(/grid-template-columns:\s*subgrid/);
    expect(row).toMatch(/grid-column:\s*1 \/ -1/);
    expect(rule(".trade-check > .trade-check-name")).toMatch(/grid-column:\s*1\b/);
    expect(rule(".trade-check > .trade-check-value")).toMatch(/grid-column:\s*2\b/);
    expect(rule(".trade-check > .trade-check-mark")).toMatch(/grid-column:\s*3\b/);
  });

  it("right-aligns the value with tabular digits and keeps it on one line", () => {
    const value = rule(".trade-check > .trade-check-value");
    expect(value).toMatch(/text-align:\s*right/);
    expect(value).toMatch(/font-variant-numeric:\s*tabular-nums/);
    expect(value).toMatch(/white-space:\s*nowrap/);
  });

  it("draws a tick for pass and a cross for fail, different in form", () => {
    const pass = rule(".trade-check-mark.trade-check-pass > .trade-check-glyph");
    const fail = rule(".trade-check-mark.trade-check-fail > .trade-check-glyph");
    expect(pass).toMatch(/border-right:/);
    expect(pass).toMatch(/border-bottom:/);
    expect(pass).toMatch(/transform:\s*rotate\(45deg\)/);
    expect(fail).toMatch(/linear-gradient\(45deg/);
    expect(fail).toMatch(/linear-gradient\(-45deg/);
    expect(fail).not.toMatch(/border-/);
    expect(pass).not.toMatch(/gradient/);
  });

  // Hand-worked: row "Position size / 30.00% / 50.00% / Pass" fills name (track 1), value (track 2) and mark (track 3)
  // on one line at every width, because no rule changes the template or moves the mark to row 2.
  it("has no narrow-width rule or container query that moves the mark", () => {
    const block = css.slice(css.indexOf("--hh-checks-columns"), css.indexOf(".trade-sim-verdict"));
    // Task 10.57 allows exactly one block: @media (max-width: 40rem) with the four checks rules below.
    // It is removed from the slice, then no other @media or @container may remain.
    const narrow = /@media \(max-width: 40rem\)\s*\{(?:[^{}]*\{[^}]*\})*\s*\}/.exec(block);
    expect(narrow).not.toBeNull();
    const narrowRules = cssBlocks(narrow?.[0] ?? "").map((b) => ({
      selector: b.selector,
      media: b.media,
      declarations: declarationsOf(b.body),
    }));
    expect(narrowRules).toEqual([
      { selector: ".trade-check", media: "(max-width: 40rem)", declarations: [["row-gap", "calc(var(--hh-space-unit) / 2)"]] },
      {
        selector: ".trade-check > .trade-check-name",
        media: "(max-width: 40rem)",
        declarations: [["grid-column", "1 / -1"], ["min-width", "0"], ["overflow-wrap", "anywhere"]],
      },
      {
        selector: ".trade-check > .trade-check-value",
        media: "(max-width: 40rem)",
        declarations: [["grid-column", "1 / 3"], ["grid-row", "2"], ["text-align", "start"]],
      },
      { selector: ".trade-check > .trade-check-mark", media: "(max-width: 40rem)", declarations: [["grid-row", "2"]] },
    ]);
    expect(block.replace(narrow?.[0] ?? "", "")).not.toMatch(/@container|@media/);
    expect((css.match(/--hh-checks-columns\s*:/g) ?? []).length).toBe(1);
    const mark = rule(".trade-check > .trade-check-mark");
    expect(mark).toMatch(/grid-row:\s*1\b/);
    expect(mark).not.toMatch(/grid-row:\s*2|grid-column:\s*1 \/ -1|justify-self/);
  });

  it("has exactly three tracks: one 1fr name track and two max-content tracks", () => {
    const template = /--hh-checks-columns:\s*([^;]*);/.exec(rule(".trade-checks-list"))?.[1]?.trim();
    expect(template).toBe("minmax(0, 1fr) max-content max-content");
  });

  it("colours the mark with the wrong variable for fail and the correct variable for pass", () => {
    expect(rule(".trade-check-mark.trade-check-fail")).toMatch(/(^|[;\s])color:\s*var\(--hh-color-wrong\)/);
    expect(rule(".trade-check-mark.trade-check-pass")).toMatch(/(^|[;\s])color:\s*var\(--hh-color-correct\)/);
    // The glyph draws with currentColor, so it takes the same variable.
    expect(rule(".trade-check-mark.trade-check-pass > .trade-check-glyph")).toMatch(/currentColor/);
    expect(rule(".trade-check-mark.trade-check-fail > .trade-check-glyph")).toMatch(/currentColor/);
  });

  it("adds no colour literal in the checks block", () => {
    const start = css.indexOf("--hh-checks-columns");
    const end = css.indexOf(".trade-sim-verdict");
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const block = css.slice(start, end);
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color-mix)\(/);
    expect(block).not.toMatch(/(^|[;\s])(color|background-color|border-color):\s*(white|black|red|green|blue|gray|grey|orange|yellow)\b/);
  });

  it("uses no order property, no reverse direction and no inline style", () => {
    const rules = [".trade-checks-list", ".trade-check", ".trade-check-glyph"].map((s) => rule(s)).join("\n");
    expect(rules).not.toMatch(/\border\s*:|-reverse/);
    render(<ChecksList warnings={warnings} fmt={fmt} t={t} />);
    expect(document.querySelectorAll("[style]")).toHaveLength(0);
  });
});
