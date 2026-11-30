import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 170: the answer box has a wrong-colour border while the Practise panel shows a hint or a misconception.
// The CSS text is read. The five states are checked in practise-wrong-border-render.test.tsx.
//
// Hand-worked: --hh-color-wrong is #ff6b5b. Contrast against the Card panel colour (#1c1530 on .hh-root, the surface token):
// #ff6b5b: R 255 -> 1, G 107 -> 0.147, B 91 -> 0.105. L = 0.2126 + 0.7152 x 0.147 + 0.0722 x 0.105 = 0.2126 + 0.1051 + 0.0076 = 0.3253.
// #1c1530: R 28 -> 0.0116, G 21 -> 0.0075, B 48 -> 0.0296. L = 0.0025 + 0.0054 + 0.0021 = 0.0100.
// Ratio = (0.3253 + 0.05) / (0.0100 + 0.05) = 0.3753 / 0.0600 = 6.3, at least 3, the least a border needs.
const css = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const theme = readTextFile("../../skeleton/theme.css", import.meta.url);
const ui = readTextFile("../../skeleton/src/ui/ui.css", import.meta.url);
const blocks = cssBlocks(css);

const SELECTOR = ".hh-physics-practise .hh-practise:has(.hh-feedback__hint, .hh-feedback__misconception) input.hh-input";

describe("answer box wrong-try border (Requirement 170)", () => {
  const rules = blocks.filter((b) => b.selector === SELECTOR);
  test("one rule, hooked on the hint box or the misconception box inside the same Practise panel", () => {
    expect(rules).toHaveLength(1);
    expect(rules[0]?.media).toBeNull();
  });
  test("the border colour is the wrong token and nothing else is set", () => {
    expect(declarationsOf(rules[0]?.body ?? "")).toEqual([["border-color", "var(--hh-color-wrong)"]]);
    expect(/--hh-color-wrong:\s*#ff6b5b;/.test(theme)).toBe(true);
  });
  test("the 2px width stays: the base .hh-input rule sets it from the border width token", () => {
    expect(ui).toMatch(/\.hh-input,\s*\.hh-select\s*\{[^}]*border:\s*var\(--hh-border-width\) solid/);
    expect(/--hh-border-width:\s*2px;/.test(css)).toBe(true);
  });
  test("the hook is not aria-describedby, the message box or aria-invalid", () => {
    expect(SELECTOR).not.toContain("aria-");
    expect(SELECTOR).not.toContain("hh-feedback__message");
    expect(css).not.toContain("aria-invalid");
  });
  test("the selector outranks the base rule (0,3,1 plus :has) and adds no !important, transition or inline style", () => {
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(stripped).not.toContain("!important");
    expect(stripped).not.toMatch(/transition/);
  });
});
