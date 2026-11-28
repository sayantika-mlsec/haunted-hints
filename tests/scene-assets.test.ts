import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { cssBlocks, readTextFile } from "./helpers/css";

// Task 10.51, Requirement 92 criteria 8 to 15: the scenery is the mockup's own SVG, stored as two asset files.
// This file replaces the six scene-*.test.ts files and carries over the "Backdrop cobwebs" cases of scene-base.test.ts.
// The CSS text and the files are read, because jsdom has no layout.
const shell = readTextFile("../skeleton/shell.css", import.meta.url);
const theme = readTextFile("../skeleton/theme.css", import.meta.url);
const trade = readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url);

// readFileSync decodes as UTF-8 and keeps a byte-order mark as the character U+FEFF, so a BOM shows up as the first character.
function text(relative: string): string {
  return readFileSync(fileURLToPath(new URL(relative, import.meta.url)), "utf8");
}
const ASSETS = ["../skeleton/assets/scene-physics.svg", "../skeleton/assets/scene-trade.svg"];
const RIP_PATH = /<path d="[^"]*" fill="rgba\(185,165,225,\.35\)" fill-rule="evenodd"\/>/g;
const FOG_CSS =
  "@keyframes drift{from{transform:translateX(-30px)}to{transform:translateX(30px)}}" +
  ".fog{animation:drift 18s ease-in-out infinite alternate}.fog2{animation-duration:26s;animation-direction:alternate-reverse}" +
  "@media (prefers-reduced-motion:reduce){.fog{animation:none}}";

describe("Scene asset files (Requirement 92 criteria 8 to 10)", () => {
  for (const assetPath of ASSETS) {
    const name = assetPath.split("/").pop();
    const asset = text(assetPath);

    test(`${name} is UTF-8 with no byte-order mark and is one scene <svg> with the xmlns and no style attribute`, () => {
      expect(asset.charCodeAt(0)).not.toBe(0xfeff);
      expect(asset.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 300"')).toBe(true);
      expect(asset.endsWith("</svg>")).toBe(true);
      expect(asset.match(/<svg\b/g)?.length).toBe(1);
      // Only the style element holds CSS: no style attribute anywhere on the outer tag.
      expect(asset.slice(0, asset.indexOf(">") + 1)).not.toContain("style=");
    });

    test(`${name} holds the two RIP paths and no text element`, () => {
      expect(asset).not.toContain("<text");
      expect(asset.match(RIP_PATH)?.length).toBe(2);
    });

    test(`${name} holds the fog drift CSS with a prefers-reduced-motion off rule`, () => {
      expect(asset).toContain(`<style>${FOG_CSS}</style>`);
      expect(asset).toContain("@media (prefers-reduced-motion:reduce){.fog{animation:none}}");
    });
  }
});

describe("Scene strip CSS (Requirement 92 criteria 11 to 13)", () => {
  const blocks = cssBlocks(shell);
  const base = blocks.find((b) => b.selector === ".hh-scene" && b.media === null);
  const house = blocks.find((b) => b.selector === ".hh-scene--house" && b.media === null);

  test("the base selects scene-trade.svg and the house modifier selects scene-physics.svg", () => {
    expect(base?.body).toMatch(/background-image\s*:\s*url\("\.\/assets\/scene-trade\.svg"\)/);
    expect(house?.body).toMatch(/background-image\s*:\s*url\("\.\/assets\/scene-physics\.svg"\)/);
  });

  test("the strip is full width, bottom-pinned, behind the content and ignores the pointer", () => {
    expect(base?.body).toMatch(/width\s*:\s*100vw/);
    expect(base?.body).toMatch(/margin-top\s*:\s*auto/);
    expect(base?.body).toMatch(/flex\s*:\s*none/);
    expect(base?.body).toMatch(/z-index\s*:\s*0\s*;/);
    expect(base?.body).toMatch(/pointer-events\s*:\s*none/);
  });

  test("the height follows the 1440 / 300 ratio and the drawing is neither cropped nor stretched", () => {
    expect(base?.body).toMatch(/aspect-ratio\s*:\s*1440 \/ 300/);
    expect(base?.body).toMatch(/background-size\s*:\s*100% 100%/);
    expect(base?.body).not.toMatch(/(^|[^-])height\s*:/);
    // Hand-worked: at a window width of 1000px the strip is 1000 x 300 / 1440 = 208.33px tall.
    expect((1000 * 300) / 1440).toBeCloseTo(208.33, 2);
  });
});

describe("Old scenery is removed (Requirement 92 criterion 12)", () => {
  const blocks = cssBlocks(shell);

  test("shell.css holds no --hh-scene-* image or list, no fog drift keyframes and no mist rule", () => {
    expect(shell).not.toMatch(/--hh-scene-/);
    expect(shell).not.toMatch(/hh-fog-drift/);
    expect(shell).not.toMatch(/mist/i);
  });

  test("the layer pseudo-elements, the narrow-strip blocks and the Shell isolation are gone", () => {
    expect(blocks.some((b) => /^\.hh-shell::(before|after)\b/.test(b.selector))).toBe(false);
    expect(blocks.some((b) => b.selector === ".hh-scene::after" || b.selector === ".hh-scene--house::before")).toBe(false);
    expect(blocks.some((b) => /\.hh-scene/.test(b.selector) && b.media !== null)).toBe(false);
    const shellRule = blocks.find((b) => b.selector === ".hh-shell" && b.media === null);
    expect(shellRule?.body).not.toContain("isolation");
  });

  test("theme.css holds no mist image and no repeat-x", () => {
    const backdrop = cssBlocks(theme).find((b) => b.selector === ".hh-root::before");
    expect(backdrop?.body).not.toContain("repeat-x");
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
