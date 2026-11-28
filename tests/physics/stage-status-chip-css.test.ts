import { describe, expect, test } from "vitest";
import { cssBlocks, contrastRatio, declarationsOf, readTextFile } from "../helpers/css";
// Task 10.21, Requirement 99: the Stage status chip, read from the CSS text.
//
// Hand-worked contrast (WCAG: linear = ((c/255 + 0.055) / 1.055) ^ 2.4, L = 0.2126 R + 0.7152 G + 0.0722 B):
//   Chip text #ece6f5 (236, 230, 245): linear 0.8389, 0.7913, 0.9131
//     L = 0.2126 x 0.8389 + 0.7152 x 0.7913 + 0.0722 x 0.9131 = 0.17835 + 0.56594 + 0.06593 = 0.8102
//   Chip background #17112a (23, 17, 42): linear 0.00857, 0.00560, 0.02311
//     L = 0.001822 + 0.004005 + 0.001669 = 0.007496
//     contrast = (0.8102 + 0.05) / (0.007496 + 0.05) = 0.8602 / 0.057496 = 14.96
//   Wrong text #ffb3a6 (255, 179, 166): linear 1, 0.4506, 0.3813
//     L = 0.2126 + 0.32225 + 0.02753 = 0.5624
//   Wrong background #2a1414 (42, 20, 20): linear 0.02311, 0.00699, 0.00699
//     L = 0.004913 + 0.005000 + 0.000505 = 0.010418
//     contrast = (0.5624 + 0.05) / (0.010418 + 0.05) = 0.6124 / 0.060418 = 10.14
// Both are above 4.5 (Requirement 5).
// Sizes: 0.875rem x 16px = 14px, 0.625rem = 10px, padding 0.5rem 0.75rem = 8px 12px.
const physicsCss = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const themeCss = readTextFile("../../skeleton/theme.css", import.meta.url);
const uiCss = readTextFile("../../skeleton/src/ui/ui.css", import.meta.url);
const physics = cssBlocks(physicsCss);

function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of physics.filter((x) => x.media === null && x.selector.split(",").map((s) => s.trim()).includes(selector))) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

function token(css: string, name: string): string {
  const m = new RegExp("--" + name + ":\\s*(#[0-9a-fA-F]{6});").exec(css);
  if (m === null) throw new Error("token not found: " + name);
  return m[1].toLowerCase();
}

const CHIP = ".hh-physics-stage__status";
const WRONG = '.hh-physics-stage__status[data-state="wrong"]';

describe("Stage status chip (Requirement 99.2, 99.3, 99.6)", () => {
  const chip = declarations(CHIP);
  const wrong = declarations(WRONG);

  test("background token resolves to #17112a", () => {
    expect(chip.get("background")).toBe("var(--hh-physics-pill-background)");
    expect(token(physicsCss, "hh-physics-pill-background")).toBe("#17112a");
  });
  test("radius 0.625rem, padding 0.5rem 0.75rem, size 0.875rem, as wide as its text", () => {
    expect(chip.get("border-radius")).toBe("var(--hh-radius-control)");
    expect(/--hh-radius-control:\s*0\.625rem;/.test(themeCss)).toBe(true);
    expect(chip.get("padding")).toBe("0.5rem 0.75rem");
    expect(chip.get("font-size")).toBe("0.875rem");
    expect(chip.get("width")).toBe("fit-content");
    expect(chip.get("color")).toBe("var(--hh-color-text)");
  });
  test("the wrong state uses the wrong box background and text tokens", () => {
    expect(wrong.get("background")).toBe("var(--hh-color-wrong-box)");
    expect(wrong.get("color")).toBe("var(--hh-color-wrong-box-text)");
    expect(token(themeCss, "hh-color-wrong-box")).toBe("#2a1414");
    expect(token(themeCss, "hh-color-wrong-box-text")).toBe("#ffb3a6");
  });
  test("uses no px, transition, order or -reverse", () => {
    for (const d of [chip, wrong]) {
      for (const [p, v] of d) {
        expect(v, p).not.toMatch(/px/);
        expect(v, p).not.toMatch(/-reverse/);
        expect(p).not.toBe("order");
        expect(p).not.toMatch(/^transition/);
      }
    }
  });
  test("the chip text pair has contrast 14.96 and the wrong pair 10.14, both at least 4.5", () => {
    const text = token(uiCss, "hh-color-text");
    expect(text).toBe("#ece6f5");
    expect(contrastRatio(text, "#17112a")).toBeCloseTo(14.96, 1);
    expect(contrastRatio("#ffb3a6", "#2a1414")).toBeCloseTo(10.14, 1);
    expect(contrastRatio(text, "#17112a")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#ffb3a6", "#2a1414")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the givens rules are unchanged (Requirement 99.1)", () => {
  test("the second h3 and the second ul keep order 1 and nothing else", () => {
    const d = declarations(".hh-physics-practise .hh-practise > h3.hh-subheading:nth-of-type(2)");
    expect([...d]).toEqual([["order", "1"]]);
    const u = declarations(".hh-physics-practise .hh-practise > ul:nth-of-type(2)");
    expect([...u]).toEqual([["order", "1"]]);
  });
});
