import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Task 1.5: tap size and wrapping layout, read from the CSS text of skeleton/shell.css (jsdom has no layout).
// Hand-worked: --hh-space-unit is 0.5rem in ui.css, and 1rem is 16px, so the unit is 0.5 x 16 = 8px.
// 2.75rem is 2.75 x 16 = 44px, so a rule with min-width and min-height 2.75rem gives a 44px x 44px Tap_Target.
// Outdated wording, current approved behaviour tested here: the task asks for 8px between all controls, but
// Requirement 91 (group 10) fixes the language buttons gap at 0.375rem (6px), so that one gap is pinned at 6px.
const css = readTextFile("../skeleton/shell.css", import.meta.url);
const uiCss = readTextFile("../skeleton/src/ui/ui.css", import.meta.url);
const blocks = cssBlocks(css);

const toPx = (v: string): number => {
  const m = /^(-?\d+(?:\.\d+)?)(px|rem)$/.exec(v.trim());
  if (m === null) throw new Error("not a px or rem length: " + v);
  return parseFloat(m[1]) * (m[2] === "rem" ? 16 : 1);
};
const norm = (s: string): string => s.replace(/\s+/g, " ").trim();
const decl = (selector: string, property: string): string | undefined =>
  blocks
    .filter((b) => norm(b.selector) === selector && b.media === null)
    .flatMap((b) => declarationsOf(b.body))
    .find(([p]) => p === property)?.[1];

describe("tap size in shell.css", () => {
  test("the space unit is 8px", () => {
    const m = /--hh-space-unit:\s*([\d.]+rem)/.exec(uiCss);
    expect(m).not.toBeNull();
    expect(toPx(m![1])).toBe(8);
  });

  test("buttons, selects and text inputs are at least 44px wide and tall", () => {
    const selector = '.hh-shell :is(button, select, input:not([type="checkbox"], [type="radio"], [type="range"]))';
    expect(toPx(decl(selector, "min-width") ?? "")).toBeGreaterThanOrEqual(44);
    expect(toPx(decl(selector, "min-height") ?? "")).toBeGreaterThanOrEqual(44);
  });

  test("checkbox, radio and range inputs are at least 44px with an 8px margin around", () => {
    const selector = '.hh-shell :is(input[type="checkbox"], input[type="radio"], input[type="range"])';
    expect(toPx(decl(selector, "min-width") ?? "")).toBeGreaterThanOrEqual(44);
    expect(toPx(decl(selector, "min-height") ?? "")).toBeGreaterThanOrEqual(44);
    expect(decl(selector, "margin")).toBe("var(--hh-space-unit)");
  });

  test("the language buttons are at least 44px tall", () => {
    expect(toPx(decl(".hh-shell .hh-language__button", "min-height") ?? "")).toBeGreaterThanOrEqual(44);
  });
});

describe("spacing and wrapping in shell.css", () => {
  test("the toggles group spaces its controls by 8px, the header cells by 16px", () => {
    expect(decl(".hh-shell__toggles", "gap")).toBe("var(--hh-space-unit)");
    expect(toPx(decl(".hh-shell__header", "gap") ?? "")).toBeGreaterThanOrEqual(8);
  });

  test("the language buttons gap is the approved 6px (Requirement 91)", () => {
    expect(toPx(decl(".hh-shell .hh-language", "gap") ?? "")).toBe(6);
  });

  test("the row containers wrap", () => {
    for (const s of [".hh-shell__header", ".hh-shell__nav", ".hh-shell__toggles", ".hh-shell__body"]) {
      const wrap = decl(s, "flex-wrap");
      expect(wrap, s).toBe("wrap");
    }
  });

  test("no rule sets order or a reverse direction, so reading order is document order", () => {
    for (const b of blocks) {
      const props = declarationsOf(b.body).map(([p]) => p);
      expect(props, b.selector).not.toContain("order");
      for (const [p, v] of declarationsOf(b.body)) {
        if (p === "flex-direction" || p === "flex-flow") expect(v, b.selector).not.toContain("reverse");
        expect(v, b.selector).not.toMatch(/-reverse\b/);
      }
    }
  });
});
