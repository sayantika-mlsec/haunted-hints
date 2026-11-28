import { describe, expect, it } from "vitest";
import { cssBlocks, readTextFile } from "./helpers/css";

// Contrast checks on the backdrop images in skeleton/theme.css (the .hh-root::before rule).
//
// Method, per channel: blend = bg * (1 - a) + fill * a, then c / 255 is turned into linear light
// (c / 255 <= 0.04045 ? c / 12.92 : ((c / 255 + 0.055) / 1.055) ^ 2.4),
// L = 0.2126 R + 0.7152 G + 0.0722 B, contrast = (L1 + 0.05) / (L2 + 0.05).
//
// The moon is in the Shell header now. Its grey is checked in header-moon-contrast.test.ts.

const BACKGROUND = "#120e1c";
const TEXT = "#ece6f5";
const ORANGE = "#ff9a3c";
const MAX_OPACITY = 0.4;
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

function blend(fill: Rgb, alpha: number, bg: Rgb): Rgb {
  return [0, 1, 2].map((i) => bg[i] * (1 - alpha) + fill[i] * alpha) as Rgb;
}

function contrast(a: Rgb, b: Rgb): number {
  const la = luminanceOf(a);
  const lb = luminanceOf(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

interface Paint {
  kind: "fill" | "stroke";
  colour: string;
  opacity: number;
}

function attribute(tag: string, name: string): string | null {
  const m = new RegExp("(?:^|\\s)" + name + "\\s*=\\s*(?:'([^']*)'|\"([^\"]*)\")").exec(tag);
  return m === null ? null : (m[1] ?? m[2]);
}

// Reads fill with fill-opacity and stroke with stroke-opacity from every tag. "none" is skipped.
// A missing opacity counts as 1.
function paintsOf(svg: string): Paint[] {
  const out: Paint[] = [];
  for (const m of svg.matchAll(/<[a-zA-Z][^>]*>/g)) {
    for (const kind of ["fill", "stroke"] as const) {
      const colour = attribute(m[0], kind);
      if (colour === null || colour.trim().toLowerCase() === "none") continue;
      const rawOpacity = attribute(m[0], kind + "-opacity");
      out.push({ kind, colour: colour.trim(), opacity: rawOpacity === null ? 1 : Number(rawOpacity) });
    }
  }
  return out;
}

const raw = readTextFile("../skeleton/theme.css", import.meta.url);
const rule = cssBlocks(raw).find((b) => b.selector === ".hh-root::before");

function decodedImages(): string[] {
  if (rule === undefined) return [];
  const images: string[] = [];
  for (const m of rule.body.matchAll(/url\(\s*"data:image\/svg\+xml,([^"]*)"\s*\)/g)) {
    images.push(decodeURIComponent(m[1]));
  }
  return images;
}

describe("backdrop images contrast", () => {
  const images = decodedImages();

  it("finds the .hh-root::before rule and its images", () => {
    expect(rule).toBeDefined();
    // Two cobwebs. The moon moved to the Shell header and the mist moved to the Scene_Strip.
    expect(images.length).toBe(2);
  });

  it("uses no gradient, opacity= or style= in any image", () => {
    for (const svg of images) {
      expect(svg).not.toMatch(/gradient/i);
      expect(svg).not.toMatch(/(?:^|[\s'"<])opacity\s*=/i);
      expect(svg).not.toMatch(/style\s*=/i);
    }
  });

  it("reads at least one paint from every image", () => {
    for (const svg of images) {
      expect(paintsOf(svg).length).toBeGreaterThan(0);
    }
  });

  it("keeps every opacity at most 0.4 and both text colours at 4.5 to 1 or more", () => {
    const bg = toRgb(BACKGROUND);
    for (const svg of images) {
      for (const paint of paintsOf(svg)) {
        expect(paint.opacity).toBeGreaterThan(0);
        expect(paint.opacity).toBeLessThanOrEqual(MAX_OPACITY);
        const mixed = blend(toRgb(paint.colour), paint.opacity, bg);
        expect(contrast(toRgb(TEXT), mixed)).toBeGreaterThanOrEqual(MIN_CONTRAST);
        expect(contrast(toRgb(ORANGE), mixed)).toBeGreaterThanOrEqual(MIN_CONTRAST);
      }
    }
  });

  it("gives the worked purple blend (42, 31, 62.2)", () => {
    // Purple #8a63c7 (138, 99, 199) at 0.2 over #120e1c (18, 14, 28):
    //   blend R = 18 * 0.8 + 138 * 0.2 = 42
    //   blend G = 14 * 0.8 + 99 * 0.2 = 31
    //   blend B = 28 * 0.8 + 199 * 0.2 = 62.2
    const mixed = blend(toRgb("#8a63c7"), 0.2, toRgb(BACKGROUND));
    expect(mixed[0]).toBeCloseTo(42, 5);
    expect(mixed[1]).toBeCloseTo(31, 5);
    expect(mixed[2]).toBeCloseTo(62.2, 5);
  });
});

// Bats: the .hh-bat--N rules in skeleton/shell.css.
//
// Hand-worked example, bat #8a63c7 (138, 99, 199) at 0.4 over #120e1c (18, 14, 28):
//   blend R = 18 * 0.6 + 138 * 0.4 = 66
//   blend G = 14 * 0.6 + 99 * 0.4 = 48
//   blend B = 28 * 0.6 + 199 * 0.4 = 96.4
//   linear 0.05448, 0.02956, 0.11799, so L = 0.011583 + 0.021139 + 0.008519 = 0.04124
//   page #120e1c: linear 0.006049, 0.004391, 0.011612, so L = 0.001286 + 0.003141 + 0.000838 = 0.005265
//   text   #ece6f5 (L 0.81019): (0.81019 + 0.05) / (0.04124 + 0.05) = 9.43
//   orange #ff9a3c (L 0.44697): (0.44697 + 0.05) / (0.04124 + 0.05) = 5.45
//   against the page: (0.04124 + 0.05) / (0.005265 + 0.05) = 1.65, which is above 1.5
const MIN_VISIBLE = 1.5;

const shellRaw = readTextFile("../skeleton/shell.css", import.meta.url);
const batRules = cssBlocks(shellRaw).filter((b) => b.media === null && /^\.hh-bat--\d+$/.test(b.selector));

function batImages(): string[] {
  const images: string[] = [];
  for (const rule of batRules) {
    for (const m of rule.body.matchAll(/url\(\s*"data:image\/svg\+xml,([^"]*)"\s*\)/g)) {
      images.push(decodeURIComponent(m[1]));
    }
  }
  return images;
}

describe("bat images contrast", () => {
  const images = batImages();

  it("finds the bat rules in shell.css and their images", () => {
    expect(batRules.length).toBeGreaterThanOrEqual(3);
    expect(images.length).toBeGreaterThan(0);
  });

  it("uses no gradient, opacity= or style= in any image", () => {
    for (const svg of images) {
      expect(svg).not.toMatch(/gradient/i);
      expect(svg).not.toMatch(/(?:^|[\s'"<])opacity\s*=/i);
      expect(svg).not.toMatch(/style\s*=/i);
    }
  });

  it("reads at least one paint from every image", () => {
    for (const svg of images) {
      expect(paintsOf(svg).length).toBeGreaterThan(0);
    }
  });

  it("keeps every opacity at most 0.4 and both text colours at 4.5 to 1 or more", () => {
    const bg = toRgb(BACKGROUND);
    for (const svg of images) {
      for (const paint of paintsOf(svg)) {
        expect(paint.opacity).toBeGreaterThan(0);
        expect(paint.opacity).toBeLessThanOrEqual(MAX_OPACITY);
        const mixed = blend(toRgb(paint.colour), paint.opacity, bg);
        expect(contrast(toRgb(TEXT), mixed)).toBeGreaterThanOrEqual(MIN_CONTRAST);
        expect(contrast(toRgb(ORANGE), mixed)).toBeGreaterThanOrEqual(MIN_CONTRAST);
      }
    }
  });

  it("keeps every bat at least 1.5 to 1 against the page", () => {
    const bg = toRgb(BACKGROUND);
    for (const svg of images) {
      for (const paint of paintsOf(svg)) {
        const mixed = blend(toRgb(paint.colour), paint.opacity, bg);
        expect(contrast(mixed, bg)).toBeGreaterThanOrEqual(MIN_VISIBLE);
      }
    }
  });

  it("gives the worked bat figures: blend (66, 48, 96.4), L 0.04124, text 9.43, orange 5.45, page 1.65", () => {
    const bg = toRgb(BACKGROUND);
    const mixed = blend(toRgb("#8a63c7"), 0.4, bg);
    expect(mixed[0]).toBeCloseTo(66, 5);
    expect(mixed[1]).toBeCloseTo(48, 5);
    expect(mixed[2]).toBeCloseTo(96.4, 5);
    expect(luminanceOf(mixed)).toBeCloseTo(0.04124, 4);
    expect(contrast(toRgb(TEXT), mixed)).toBeCloseTo(9.43, 2);
    expect(contrast(toRgb(ORANGE), mixed)).toBeCloseTo(5.45, 2);
    expect(contrast(mixed, bg)).toBeCloseTo(1.65, 2);
  });
});
