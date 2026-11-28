import { describe, expect, it } from "vitest";
import { readTextFile } from "./helpers/css";

// WCAG 2.x contrast of the border tokens in skeleton/theme.css (Requirements 85.1, 85.4, 88.7, 5.6).
//
// Method, per channel: c / 255 is turned into linear light
// (c / 255 <= 0.04045 ? c / 12.92 : ((c / 255 + 0.055) / 1.055) ^ 2.4),
// L = 0.2126 R + 0.7152 G + 0.0722 B, contrast = (L1 + 0.05) / (L2 + 0.05).
//
// Hand-worked example, control border #706390 on the field #120e1c:
//   L(#706390) = 0.1438 and L(#120e1c) = 0.0053
//   contrast = (0.1438 + 0.05) / (0.0053 + 0.05) = 0.1938 / 0.0553 = 3.5, which is above 3
// The other ratios are 3.2 on the panel #1c1530, 3.4 on #17112a and 3.7 on the stage panel #0b0813.
//
// The panel border #2f2547 on the panel is about 1.2 to 1, and the stage border #2a2140 on the
// stage panel is about 1.3 to 1. These two are decoration under Requirements 5.6 and 85.4, so the
// test states the ratios and does not fail on them.

const CONTROL_BORDER = "#706390";
const PANEL_BORDER = "#2f2547";
const STAGE_BORDER = "#2a2140";
const FIELD = "#120e1c";
const PANEL = "#1c1530";
const PANEL_ALT = "#17112a";
const STAGE = "#0b0813";
const MIN_CONTROL_CONTRAST = 3;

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

describe("border tokens in skeleton/theme.css", () => {
  const css = readTextFile("../skeleton/theme.css", import.meta.url);

  it("defines the thin width and the three border colours on .hh-root", () => {
    expect(css).toMatch(/--hh-border-thin:\s*1px;/);
    expect(css).toMatch(/--hh-color-panel-border:\s*#2f2547;/);
    expect(css).toMatch(/--hh-color-stage-border:\s*#2a2140;/);
    expect(css).toMatch(/--hh-color-control-border:\s*#706390;/);
  });
});

describe("control border contrast", () => {
  it("gives the worked figures: L 0.1438 and 0.0053, contrast 3.5", () => {
    expect(luminanceOf(toRgb(CONTROL_BORDER))).toBeCloseTo(0.1438, 4);
    expect(luminanceOf(toRgb(FIELD))).toBeCloseTo(0.0053, 4);
    expect(contrast(CONTROL_BORDER, FIELD)).toBeCloseTo(3.5, 1);
  });

  it("states the other ratios: 3.2 on the panel, 3.4 on #17112a, 3.7 on the stage", () => {
    expect(contrast(CONTROL_BORDER, PANEL)).toBeCloseTo(3.2, 1);
    expect(contrast(CONTROL_BORDER, PANEL_ALT)).toBeCloseTo(3.4, 1);
    expect(contrast(CONTROL_BORDER, STAGE)).toBeCloseTo(3.7, 1);
  });

  it.each([FIELD, PANEL, PANEL_ALT, STAGE])("is at least 3 to 1 against %s", (background) => {
    expect(contrast(CONTROL_BORDER, background)).toBeGreaterThanOrEqual(MIN_CONTROL_CONTRAST);
  });
});

describe("decorative borders", () => {
  it("states the ratios (panel border about 1.2 to 1, stage border about 1.3 to 1) without failing on them", () => {
    expect(contrast(PANEL_BORDER, PANEL)).toBeCloseTo(1.2, 1);
    expect(contrast(STAGE_BORDER, STAGE)).toBeCloseTo(1.3, 1);
  });
});
