import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Task 9.6: header controls wrap, set no fixed size, never clip.
// Hand-worked: at 360px a Bengali label of 30 characters at 16px is far wider than the 328px row (360 - 2 x 16).
// white-space: normal lets it break at spaces and overflow-wrap: anywhere breaks a long word, so no label is cut.
const NARROW_FILES: Array<[string, string[]]> = [
  ["../skeleton/shell.css", [".hh-shell__header", ".hh-shell__nav", ".hh-shell__toggles"]],
  ["../apps/trade-checker/ui/trade-checker.css", [".trade-tabs", ".trade-tab", ".trade-market-group", ".trade-market-button"]],
  ["../apps/physics/src/physics.css", [".hh-physics-steps", ".hh-physics-steps__item"]],
];
const FLEX_CONTAINERS = new Set([
  ".hh-shell__header",
  ".hh-shell__nav",
  ".hh-shell__toggles",
  ".trade-tabs",
  ".trade-market-group",
  ".hh-physics-steps",
]);

describe("narrow-window and Bengali wrapping", () => {
  for (const [file, selectors] of NARROW_FILES) {
    const text = readTextFile(file, import.meta.url);
    const all = cssBlocks(text);
    for (const selector of selectors) {
      test(`${selector} in ${file} wraps, has no fixed size and no clipping`, () => {
        const base = all
          .filter((b) => b.selector === selector && b.media === null)
          .flatMap((b) => declarationsOf(b.body));
        const value = (p: string) => base.find(([name]) => name === p)?.[1];
        expect(base.length).toBeGreaterThan(0);
        expect(value("white-space")).toBe("normal");
        expect(value("overflow-wrap")).toBe("anywhere");
        if (FLEX_CONTAINERS.has(selector)) expect(value("flex-wrap")).toBe("wrap");
        for (const p of ["width", "height", "max-width", "max-height", "overflow", "overflow-x", "overflow-y"]) {
          // Task 9.56: only .trade-tabs may size itself, to fit-content capped at 100%.
          if (selector === ".trade-tabs" && p === "width") expect(value(p)).toBe("fit-content");
          else if (selector === ".trade-tabs" && p === "max-width") expect(value(p)).toBe("100%");
          else expect(value(p)).toBeUndefined();
        }
        const minHeight = value("min-height");
        if (minHeight !== undefined) expect(minHeight).toBe("44px");
      });
    }
  }

  test("physics.css has no transition and no order or reverse in the step rules", () => {
    const text = readTextFile("../apps/physics/src/physics.css", import.meta.url);
    expect(text).not.toMatch(/(^|[\s;{])transition\s*:/);
    expect(text).not.toContain("-reverse");
    const steps = cssBlocks(text).filter((b) => b.selector.startsWith(".hh-physics-steps"));
    for (const b of steps) expect(declarationsOf(b.body).map(([p]) => p)).not.toContain("order");
  });
});

const css = readFileSync(fileURLToPath(new URL("../skeleton/shell.css", import.meta.url)), "utf8");

describe("shell.css", () => {
  test("the two-column look comes from wrapping: no order rule and no reverse direction", () => {
    expect(css).not.toMatch(/(^|[\s;{])order\s*:/);
    expect(css).not.toContain("-reverse");
    expect(css).toMatch(/flex-wrap:\s*wrap/);
  });

  const blocks = cssBlocks(css);
  const themeBlocks = cssBlocks(readTextFile("../skeleton/theme.css", import.meta.url));
  const decl = (selector: string, property: string, list = blocks) =>
    list
      .filter((b) => b.selector === selector && b.media === null)
      .flatMap((b) => declarationsOf(b.body))
      .find(([p]) => p === property)?.[1];

  test("the html, body rule paints the background colour and clips sideways overflow", () => {
    // The strip is 100vw wide; a 15px scrollbar would make the page 15px too wide without the clip.
    expect(decl("html,\nbody", "background", themeBlocks)).toContain("--hh-color-background");
    expect(decl("html,\nbody", "overflow-x", themeBlocks)).toBe("clip");
  });

  test("the Scene_Strip ignores the pointer and sits below the Body", () => {
    // Strip z-index 0 is lower than the Body z-index 1, so scenery never covers content.
    expect(decl(".hh-scene", "pointer-events")).toBe("none");
    const strip = Number(decl(".hh-scene", "z-index"));
    const body = Number(decl(".hh-shell__body", "z-index"));
    expect(strip).toBeLessThan(body);
  });

  test("the Shell is a flex column and the strip is pinned to the bottom", () => {
    expect(decl(".hh-shell", "display")).toBe("flex");
    expect(decl(".hh-shell", "flex-direction")).toBe("column");
    expect(decl(".hh-scene", "margin-top")).toBe("auto");
    expect(decl(".hh-scene", "flex")).toBe("none");
  });

  test("no 18.5rem bottom padding remains on .hh-shell", () => {
    // 18.5rem x 16px = 296px was the old fixed reserve for the strip.
    expect(decl(".hh-shell", "padding-bottom")).toBeUndefined();
    expect(css).not.toContain("18.5rem");
  });

  test("the last content keeps a block-end margin of at least 1rem", () => {
    expect(decl(".hh-shell__body", "margin-block-end")).toBe("1rem");
  });

  // Task 10.51: the strip shows one asset image at every width (Requirement 92 criterion 11), so the narrow-window image list is gone.
  test("no narrow-window rule changes the strip image: one asset image at every width", () => {
    expect(blocks.some((b) => b.selector === ".hh-scene" && b.media !== null)).toBe(false);
    const base = blocks.find((b) => b.selector === ".hh-scene" && b.media === null);
    expect(base?.body).toMatch(/background-image\s*:\s*url\("\.\/assets\/scene-trade\.svg"\)/);
  });
});
