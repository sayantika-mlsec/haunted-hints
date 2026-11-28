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
