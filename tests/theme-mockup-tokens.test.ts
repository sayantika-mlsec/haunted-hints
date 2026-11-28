import { describe, expect, it } from "vitest";
import { cssBlocks, readTextFile } from "./helpers/css";

// Mockup role tokens (Requirements 85.1, 85.4, 85.6, 88.2 to 88.4), group 10 task 10.2.
// Each text pair that the new colour tokens form against the panel #1c1530 and the page #120e1c
// is computed with the WCAG 2.x formula from the six-digit values and must be 4.5 to 1 or more.
//
// Method, per channel: s = c / 255, linear = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ^ 2.4,
// L = 0.2126 R + 0.7152 G + 0.0722 B, contrast = (L1 + 0.05) / (L2 + 0.05).
//
// Hand-worked example, faint text #8f83a8 (143, 131, 168) on panel #1c1530 (28, 21, 48):
//   faint linear 0.2747, 0.2270, 0.3916, so L = 0.05840 + 0.16235 + 0.02828 = 0.2490
//   panel linear 0.01161, 0.00749, 0.02956, so L = 0.00247 + 0.00536 + 0.00213 = 0.0100
//   contrast = (0.2490 + 0.05) / (0.0100 + 0.05) = 0.2990 / 0.0600 = 4.98, which is above 4.5

const PANEL = "#1c1530";
const PAGE = "#120e1c";
const MIN_CONTRAST = 4.5;

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (m === null) throw new Error("not a six-digit hex colour: " + hex);
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

function linear(byte: number): number {
  const s = byte / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function luminanceOf([r, g, b]: Rgb): number {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contrast(a: string, b: string): number {
  const la = luminanceOf(toRgb(a));
  const lb = luminanceOf(toRgb(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const themeCss = readTextFile("../skeleton/theme.css", import.meta.url);
const rootRule = cssBlocks(themeCss).find((b) => b.selector === ".hh-root" && b.media === null);
const rootBody = rootRule === undefined ? "" : rootRule.body;

function token(name: string): string {
  const m = new RegExp("--" + name + ":\\s*([^;]+);").exec(rootBody);
  if (m === null) throw new Error("token not on .hh-root: --" + name);
  return m[1].trim();
}

describe("mockup colour tokens on .hh-root", () => {
  const expected: Array<[string, string]> = [
    ["hh-color-page-glow", "#221a35"],
    ["hh-color-faint", "#8f83a8"],
    ["hh-color-stage", "#0b0813"],
    ["hh-color-chip", "#2a2140"],
    ["hh-color-field", "#120e1c"],
    ["hh-color-button-text", "#1a1208"],
    ["hh-color-selected-text", "#ffd0a0"],
    ["hh-color-wrong-text", "#ff8f7a"],
    ["hh-color-warm", "#ffb066"],
    ["hh-color-wrong-box", "#2a1414"],
    ["hh-color-wrong-box-border", "#5a2620"],
    ["hh-color-wrong-box-text", "#ffb3a6"],
    ["hh-radius-panel", "1.25rem"],
    ["hh-radius-tile", "1rem"],
    ["hh-radius-box", "0.875rem"],
    ["hh-radius-control-large", "0.75rem"],
    ["hh-radius-control", "0.625rem"],
  ];

  it.each(expected)("%s is %s", (name, value) => {
    expect(token(name)).toBe(value);
  });

  it("defines the selected tint as rgba(255, 154, 60, 0.15)", () => {
    expect(token("hh-color-selected-tint").replace(/\s+/g, "")).toBe("rgba(255,154,60,0.15)");
  });
});

describe("mockup text pairs reach 4.5 to 1", () => {
  it("gives the worked figure: faint on panel is 4.98", () => {
    expect(luminanceOf(toRgb("#8f83a8"))).toBeCloseTo(0.249, 3);
    expect(luminanceOf(toRgb(PANEL))).toBeCloseTo(0.01, 3);
    expect(contrast("#8f83a8", PANEL)).toBeCloseTo(4.98, 1);
  });

  const pairs: Array<[string, string, string, string]> = [
    ["faint", "#8f83a8", "panel", PANEL],
    ["faint", "#8f83a8", "page", PAGE],
    ["selected text", "#ffd0a0", "panel", PANEL],
    ["selected text", "#ffd0a0", "page", PAGE],
    ["wrong text", "#ff8f7a", "panel", PANEL],
    ["wrong text", "#ff8f7a", "page", PAGE],
    ["warm", "#ffb066", "panel", PANEL],
    ["warm", "#ffb066", "page", PAGE],
    ["wrong box text", "#ffb3a6", "wrong box", "#2a1414"],
    ["wrong box text", "#ffb3a6", "panel", PANEL],
    ["wrong box text", "#ffb3a6", "page", PAGE],
    ["button text", "#1a1208", "primary", "#ff9a3c"],
    ["text", "#ece6f5", "stage", "#0b0813"],
    ["muted text", "#b6a9cc", "stage", "#0b0813"],
    ["text", "#ece6f5", "chip", "#2a2140"],
    ["muted text", "#b6a9cc", "chip", "#2a2140"],
    ["text", "#ece6f5", "field", "#120e1c"],
    ["muted text", "#b6a9cc", "field", "#120e1c"],
  ];

  it.each(pairs)("%s %s on %s %s", (_nameA, fg, _nameB, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });
});
