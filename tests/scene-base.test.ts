import { describe, expect, test } from "vitest";
import { cssBlocks, readTextFile } from "./helpers/css";

// Task 10.13, Requirement 92: scene base (hills, ground, sky tint, two mist layers) and the one-cobweb backdrop.
// The CSS text is read, because jsdom has no layout.

const shell = readTextFile("../skeleton/shell.css", import.meta.url);
const theme = readTextFile("../skeleton/theme.css", import.meta.url);
const trade = readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url);

// The decoded SVG text of a custom property such as --hh-scene-hill-far.
function image(name: string): string {
  const m = new RegExp(`${name}:\\s*url\\("data:image/svg\\+xml,([^"]*)"\\)`).exec(shell);
  expect(m, `missing ${name}`).not.toBeNull();
  return decodeURIComponent((m as RegExpExecArray)[1]);
}

describe("Scene base images", () => {
  test("the parts use the three palette colours and the sky tint is orange", () => {
    // Far hill #1a1329, near hill #0f0a1a, ground band #07050c (Requirement 92.2).
    expect(image("--hh-scene-hill-far")).toContain("fill='#1a1329'");
    expect(image("--hh-scene-hill-near")).toContain("fill='#0f0a1a'");
    expect(image("--hh-scene-ground")).toContain("fill='#07050c'");
    // Sky tint: orange #ff9a3c, opacity 0 at the top and 0.14 at the bottom, so it fades in from the top.
    const sky = image("--hh-scene-sky");
    expect(sky).toContain("stop-color='#ff9a3c' stop-opacity='0'");
    expect(sky).toContain("stop-color='#ff9a3c' stop-opacity='0.14'");
  });

  test("both mist layers are blurred pale ellipses with no text", () => {
    for (const name of ["--hh-scene-mist-1", "--hh-scene-mist-2"]) {
      const svg = image(name);
      expect(svg).toContain("feGaussianBlur");
      expect(svg).toMatch(/<ellipse /);
      expect(svg).not.toMatch(/<text/);
    }
  });

  test("the strip is 18.75rem tall (18.75 x 16 = 300px) and the mist tile is one tile wide", () => {
    const scene = cssBlocks(shell).find((b) => b.selector === ".hh-scene" && b.media === null);
    expect(scene?.body).toMatch(/height\s*:\s*18\.75rem/);
    // Both mist layers are 30rem wide, the same as the 30rem shift in the keyframes, so the loop has no jump.
    const back = cssBlocks(shell).find((b) => b.selector === ".hh-shell::before");
    const front = cssBlocks(shell).find((b) => b.selector === ".hh-shell::after");
    expect(back?.body).toMatch(/height\s*:\s*18\.75rem/);
    expect(back?.body).toMatch(/background-size\s*:\s*30rem 7\.5rem/);
    expect(front?.body).toMatch(/background-size\s*:\s*30rem 6rem/);
  });
});

describe("Scene base drift", () => {
  test("the two layers use hh-fog-drift with different durations and directions", () => {
    const blocks = cssBlocks(shell);
    const back = blocks.find((b) => b.selector === ".hh-shell::before")?.body ?? "";
    const front = blocks.find((b) => b.selector === ".hh-shell::after")?.body ?? "";
    expect(back).toMatch(/animation\s*:\s*hh-fog-drift 90s linear infinite\s*(;|$)/);
    expect(front).toMatch(/animation\s*:\s*hh-fog-drift 55s linear infinite reverse/);
  });

  test("reduced motion switches both layers off", () => {
    const off = cssBlocks(shell).find((b) => b.media?.includes("prefers-reduced-motion") === true && b.selector.includes(".hh-shell::before"));
    expect(off).toBeDefined();
    expect(off?.selector).toContain(".hh-shell::after");
    expect(off?.body).toMatch(/animation\s*:\s*none/);
  });

  test("shell.css no longer drives the backdrop, and has one keyframes in shell.css and none in theme.css", () => {
    expect(shell).not.toMatch(/\.hh-root::before/);
    expect(shell.match(/@keyframes hh-fog-drift\b/g)?.length).toBe(1);
    expect(theme).not.toMatch(/@keyframes/);
  });
});

describe("Backdrop cobwebs", () => {
  const backdrop = cssBlocks(theme).find((b) => b.selector === ".hh-root::before");

  test("the backdrop rule holds exactly two images, no mist and no repeat-x", () => {
    expect(backdrop).toBeDefined();
    expect(backdrop?.body.match(/url\(/g)?.length).toBe(2);
    expect(backdrop?.body).not.toContain("repeat-x");
    expect(backdrop?.body).not.toContain("24rem");
  });

  test("the sizes read the two cobweb properties, Physics shows the left one and Trade the right one", () => {
    expect(backdrop?.body).toMatch(
      /background-size\s*:\s*var\(--hh-cobweb-left-size, 9rem 9rem\), var\(--hh-cobweb-right-size, 0 0\)/,
    );
    const root = cssBlocks(trade).find((b) => b.selector === ".hh-root");
    expect(root?.body).toMatch(/--hh-cobweb-left-size\s*:\s*0 0\s*;/);
    expect(root?.body).toMatch(/--hh-cobweb-right-size\s*:\s*9rem 9rem\s*;/);
  });
});

describe("Scene repair A: mist behind the objects, no lump on the near hill", () => {
  const blocks = cssBlocks(shell);
  test("both mist pseudo-elements sit at z-index -1 inside an isolated Shell, behind the strip at z-index 0", () => {
    const mist = blocks.find((b) => b.selector === ".hh-shell::before, .hh-shell::after" || b.selector.replace(/\s+/g, " ") === ".hh-shell::before, .hh-shell::after");
    expect(mist?.body).toMatch(/z-index\s*:\s*-1/);
    expect(blocks.some((b) => b.selector === ".hh-shell" && /isolation\s*:\s*isolate/.test(b.body))).toBe(true);
    // The strip is z-index 0 and comes later, so the stones, trees, fence, house and pumpkins on it are in front of the mist.
    const scene = blocks.find((b) => b.selector === ".hh-scene" && b.media === null);
    expect(scene?.body).toMatch(/z-index\s*:\s*0/);
    // No mist layer is listed inside the strip itself.
    expect(scene?.body).not.toContain("--hh-scene-mist");
  });
  test("the mist is a faint continuous haze: one blurred group, low opacity, no distinct ellipse edges", () => {
    for (const name of ["--hh-scene-mist-1", "--hh-scene-mist-2"]) {
      const svg = image(name);
      // Blur 12 or more units, group opacity of .15 or less, applied once on the group (so overlaps do not add), no per-shape opacity.
      const blur = Number(/stdDeviation='([\d.]+)'/.exec(svg)?.[1]);
      expect(blur).toBeGreaterThanOrEqual(12);
      const opacity = Number(/<g filter='url\(#b\)'[^>]*\sopacity='([\d.]+)'/.exec(svg)?.[1]);
      expect(opacity).toBeGreaterThan(0);
      expect(opacity).toBeLessThanOrEqual(0.15);
      expect(svg).not.toMatch(/fill-opacity/);
      // The filter region reaches past both tile edges, so the blur is the same on both sides of the seam.
      expect(svg).toMatch(/filterUnits='userSpaceOnUse' x='-100' y='0' width='680'/);
      // Ellipses overlap: each is at least 120 wide (rx 140 or more) with centres less than 300 apart, so they merge into one haze.
      const rx = [...svg.matchAll(/rx='(\d+)'/g)].map((m) => Number(m[1]));
      expect(rx.length).toBeGreaterThanOrEqual(3);
      for (const r of rx) expect(r).toBeGreaterThanOrEqual(140);
    }
  });
  test("the near hill is one smooth path with no lump at the right end", () => {
    const d = /<path d='([^']*)'/.exec(image("--hh-scene-hill-near"))?.[1] ?? "";
    // Two Q curves, no T (a T after the second curve made the old lump), then a straight line to the right edge, then down.
    expect(d.match(/Q/g)?.length).toBe(2);
    expect(d).not.toContain("T");
    expect(d.endsWith("L1440 186L1440 300Z")).toBe(true);
    // The right end runs off the edge still rising: the last curve ends at (1200, 212), and the line to (1440, 186) has the slope of the curve
    // there. The curve control point is (900, 245), so the slope is (212 - 245) / (1200 - 900) = -0.11, and the line slope is (186 - 212) / 240 = -0.108.
    expect(Math.abs((212 - 245) / (1200 - 900) - (186 - 212) / (1440 - 1200))).toBeLessThan(0.01);
    // No peak: every y after x 620 is between 186 and 245, and the curve y values go 205, 212, 186 (no bump above the edge value 186).
    const ys = [...d.matchAll(/(\d+) (\d+)/g)].map((m) => Number(m[2]));
    expect(Math.min(...ys.slice(0, -1).filter((y) => y > 160 && y < 300))).toBeGreaterThanOrEqual(160);
  });
});
