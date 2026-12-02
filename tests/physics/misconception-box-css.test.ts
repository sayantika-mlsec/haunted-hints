import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 106: the Physics misconception box. jsdom has no layout, so the CSS text is read.
// Contrast, WCAG 2.x. Channel c in 0..1 becomes linear: c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ^ 2.4.
// L = 0.2126 R + 0.7152 G + 0.0722 B. Ratio = (L_light + 0.05) / (L_dark + 0.05).
// Box #2a1414: R 42/255 = 0.1647 -> 0.0232, G and B 20/255 = 0.0784 -> 0.0070.
//   L = 0.2126 x 0.0232 + (0.7152 + 0.0722) x 0.0070 = 0.0049 + 0.0055 = 0.0104.
// Title #ffb3a6: R 1 -> 1, G 179/255 -> 0.4508, B 166/255 -> 0.3815.
//   L = 0.2126 + 0.7152 x 0.4508 + 0.0722 x 0.3815 = 0.5625. Ratio = 0.6125 / 0.0604 = 10.1 (at least 4.5).
// Body #f0d9d4: R 240/255 -> 0.8714, G 217/255 -> 0.6939, B 212/255 -> 0.6584.
//   L = 0.1853 + 0.4963 + 0.0475 = 0.7291. Ratio = 0.7791 / 0.0604 = 12.9 (at least 4.5).

const physicsCss = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const shellCss = readTextFile("../../skeleton/shell.css", import.meta.url);
const themeCss = readTextFile("../../skeleton/theme.css", import.meta.url);
const blocks = cssBlocks(physicsCss);

function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.selector === selector && x.media === null)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c: number): number => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const box = ".hh-physics-practise .hh-feedback__misconception";

describe("Physics misconception box", () => {
  test("box values", () => {
    const d = declarations(box);
    expect(d.get("background")).toBe("var(--hh-color-wrong-box)");
    expect(d.get("border")).toBe("var(--hh-border-thin) solid var(--hh-color-wrong-box-border)");
    expect(d.get("padding")).toBe("1rem 1.125rem");
    expect(d.get("gap")).toBe("0.375rem");
    expect(themeCss).toMatch(/--hh-border-thin:\s*1px/);
    expect(themeCss).toMatch(/--hh-radius-box:\s*0\.875rem/);
    expect(physicsCss).toMatch(/\.hh-physics-practise \.hh-feedback__misconception,[^{]*\{[^}]*border-radius:\s*var\(--hh-radius-box\)/);
  });

  test("title and body", () => {
    // The label and the name have separate rules (see misconception-stand-out-css.test.ts for their values).
    const label = declarations(`${box} .hh-feedback__label`);
    expect(label.get("font-weight")).toBe("600");
    expect(label.get("color")).toBe("var(--hh-color-wrong-text)");
    const name = declarations(`${box} .hh-feedback__name`);
    expect(name.get("font-weight")).toBe("700");
    expect(name.get("color")).toBe("var(--hh-color-text)");
    const body = declarations(`${box} .hh-feedback__reason`);
    expect(body.get("font-size")).toBe("0.9375rem");
    expect(body.get("line-height")).toBe("1.5");
    expect(body.get("color")).toBe("var(--hh-physics-misconception-body)");
    expect(declarations(".hh-root").get("--hh-physics-misconception-body")).toBe("#f0d9d4");
  });

  test("contrast of each text pair is at least 4.5 to 1", () => {
    expect(ratio("#ffb3a6", "#2a1414")).toBeGreaterThanOrEqual(4.5);
    expect(ratio("#f0d9d4", "#2a1414")).toBeGreaterThanOrEqual(4.5);
    expect(themeCss).toMatch(/--hh-color-wrong-box:\s*#2a1414/);
    expect(themeCss).toMatch(/--hh-color-wrong-box-text:\s*#ffb3a6/);
  });

  test("empty state: no border, background or padding", () => {
    expect(blocks.some((b) => b.selector === ".hh-physics-practise .hh-feedback")).toBe(false);
    expect(shellCss).toMatch(/\.hh-feedback:empty[^{]*\{[^}]*padding:\s*0;[^}]*border:\s*0;[^}]*background:\s*none/);
    const flex = declarations(".hh-physics-practise .hh-feedback:not(:empty)");
    expect(flex.get("background")).toBe("transparent");
  });
});
