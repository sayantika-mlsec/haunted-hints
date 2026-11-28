import { describe, expect, it } from "vitest";
import { cssBlocks, readTextFile } from "./helpers/css";

// The Header_Moon is a flat grey crescent in skeleton/shell.css. Its grey must be at least 3 to 1 against the page.
//
// Hand-worked example, moon #9a9a9a (154, 154, 154) over the page #120e1c (18, 14, 28), no opacity:
//   moon:  154 / 255 = 0.60392, linear = ((0.60392 + 0.055) / 1.055) ^ 2.4 = 0.62456 ^ 2.4 = 0.3232
//          grey, so L = (0.2126 + 0.7152 + 0.0722) * 0.3232 = 0.3232
//   page:  linear 18 -> 0.006049, 14 -> 0.004391, 28 -> 0.011612
//          L = 0.2126 * 0.006049 + 0.7152 * 0.004391 + 0.0722 * 0.011612 = 0.001286 + 0.003141 + 0.000838 = 0.005265
//   contrast = (0.3232 + 0.05) / (0.005265 + 0.05) = 0.3732 / 0.055265 = 6.75, which is above 3

const BACKGROUND = "#120e1c";
const MIN_CONTRAST = 3;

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

const css = readTextFile("../skeleton/shell.css", import.meta.url);
const moonRule = cssBlocks(css).find((b) => b.selector === ".hh-shell__moon");

function moonImage(): string {
  if (moonRule === undefined) return "";
  const m = /url\(\s*"data:image\/svg\+xml,([^"]*)"\s*\)/.exec(moonRule.body);
  return m === null ? "" : decodeURIComponent(m[1]);
}

describe("Header_Moon grey", () => {
  const svg = moonImage();

  it("finds the moon rule and its image, tilted about 20 degrees to the left", () => {
    expect(moonRule).toBeDefined();
    expect(svg).not.toBe("");
    expect(svg).toMatch(/rotate\(-20[ )]/);
  });

  it("gives the worked contrast of 6.75 to 1 for #9a9a9a over #120e1c", () => {
    expect(contrast(toRgb("#9a9a9a"), toRgb(BACKGROUND))).toBeCloseTo(6.75, 1);
  });

  it("draws every paint at full opacity in a grey at least 3 to 1 against the page", () => {
    const fills = Array.from(svg.matchAll(/fill='(#[0-9a-fA-F]{6})'/g)).map((m) => m[1]);
    expect(fills.length).toBeGreaterThan(0);
    expect(svg).not.toMatch(/opacity/i);
    for (const colour of fills) {
      const [r, g, b] = toRgb(colour);
      expect(r === g && g === b).toBe(true);
      expect(contrast(toRgb(colour), toRgb(BACKGROUND))).toBeGreaterThanOrEqual(MIN_CONTRAST);
    }
  });
});
