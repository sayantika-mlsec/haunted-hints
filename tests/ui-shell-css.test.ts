import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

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

  test("a narrow-window rule gives the strip a shorter image list", () => {
    const narrow = blocks.find((b) => b.selector === ".hh-scene" && b.media !== null);
    expect(narrow?.media).toContain("40rem");
    expect(narrow?.body).toContain("background-image");
  });
});
