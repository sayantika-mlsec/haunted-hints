import { describe, expect, it } from "vitest";

// WCAG 2.x contrast of the correct and wrong colours (skeleton/theme.css) against the panel colour.
// The panel colour is --hh-color-surface of the dark palette (physics.css and trade-checker.css): #1c1530.
//
// Method, per channel: c / 255 is turned into linear light
// (c / 255 <= 0.04045 ? c / 12.92 : ((c / 255 + 0.055) / 1.055) ^ 2.4),
// L = 0.2126 R + 0.7152 G + 0.0722 B, contrast = (L1 + 0.05) / (L2 + 0.05).
//
// Hand-worked example, correct #7ee0b5 (126, 224, 181) on panel #1c1530 (28, 21, 48):
//   correct linear 0.2087, 0.7454, 0.4621, so L = 0.04436 + 0.53311 + 0.03336 = 0.6108
//   panel   linear 0.01161, 0.00750, 0.02956, so L = 0.002469 + 0.005363 + 0.002134 = 0.009966
//   contrast = (0.6108 + 0.05) / (0.009966 + 0.05) = 0.6608 / 0.059966 = 11.02, which is above 4.5

const CORRECT = "#7ee0b5";
const WRONG = "#ff6b5b";
const PANEL = "#1c1530";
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

function contrast(a: Rgb, b: Rgb): number {
  const la = luminanceOf(a);
  const lb = luminanceOf(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe("correct and wrong colours contrast", () => {
  it("gives the worked figures: correct L 0.6108, panel L 0.009966, contrast 11.02", () => {
    expect(luminanceOf(toRgb(CORRECT))).toBeCloseTo(0.6108, 3);
    expect(luminanceOf(toRgb(PANEL))).toBeCloseTo(0.009966, 4);
    expect(contrast(toRgb(CORRECT), toRgb(PANEL))).toBeCloseTo(11.02, 1);
  });

  it("keeps the correct colour at 4.5 to 1 or more on the panel", () => {
    expect(contrast(toRgb(CORRECT), toRgb(PANEL))).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });

  it("keeps the wrong colour at 4.5 to 1 or more on the panel", () => {
    expect(contrast(toRgb(WRONG), toRgb(PANEL))).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });
});
