import { describe, expect, it } from "vitest";
import { cssBlocks, readTextFile } from "./helpers/css";

// Requirement 85.1 token that was missing from skeleton/theme.css: control text #cfc4e2.
// The stylesheets used it as var(--hh-color-control-text, #cfc4e2); the fallback is now removed,
// so the token must be defined on .hh-root with the Requirement 85.1 value.
//
// Contrast uses the WCAG 2.x formula: s = c / 255, linear = ((s + 0.055) / 1.055) ^ 2.4 when s > 0.04045,
// L = 0.2126 R + 0.7152 G + 0.0722 B, contrast = (L1 + 0.05) / (L2 + 0.05).
//
// Hand-worked example, control text #cfc4e2 (207, 196, 226) on panel #1c1530 (28, 21, 48):
//   text linear 0.6238, 0.5532, 0.7605, so L = 0.1326 + 0.3956 + 0.0549 = 0.5831
//   panel linear 0.01161, 0.00749, 0.02956, so L = 0.00247 + 0.00536 + 0.00213 = 0.0100
//   contrast = (0.5831 + 0.05) / (0.0100 + 0.05) = 0.6331 / 0.0600 = 10.55, which is above 4.5
// On page #120e1c (18, 14, 28): L = 0.00129 + 0.00314 + 0.00084 = 0.00527, so
//   contrast = 0.6331 / 0.05527 = 11.45, which is above 4.5.

const PANEL = "#1c1530";
const PAGE = "#120e1c";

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

describe("Requirement 85.1 tokens added to theme.css", () => {
  const added: Array<[string, string]> = [["hh-color-control-text", "#cfc4e2"]];

  it.each(added)("%s is %s", (name, value) => {
    expect(token(name)).toBe(value);
  });

  it("control text has the worked ratio of 10.55 on the panel and 11.45 on the page", () => {
    const text = token("hh-color-control-text");
    expect(contrast(text, PANEL)).toBeCloseTo(10.55, 1);
    expect(contrast(text, PAGE)).toBeCloseTo(11.45, 1);
  });

  it("control text is at least 4.5 to 1 on the panel and the page", () => {
    const text = token("hh-color-control-text");
    expect(contrast(text, PANEL)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text, PAGE)).toBeGreaterThanOrEqual(4.5);
  });
});
