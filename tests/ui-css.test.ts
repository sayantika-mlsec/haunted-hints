import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

// Text checks on ui.css (R14.6, R15, R18.15). jsdom has no layout, so the CSS text is read.

const cssPath = fileURLToPath(new URL("../skeleton/src/ui/ui.css", import.meta.url));
const css = readFileSync(cssPath, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

// Split by "}" into { selector, body } blocks.
const blocks = css
  .split("}")
  .map((chunk) => {
    const open = chunk.indexOf("{");
    return open < 0
      ? null
      : { selector: chunk.slice(0, open).trim(), body: chunk.slice(open + 1) };
  })
  .filter((b): b is { selector: string; body: string } => b !== null);

const THEME_PROPERTIES = [
  "--hh-color-background",
  "--hh-color-surface",
  "--hh-color-text",
  "--hh-color-muted-text",
  "--hh-color-primary",
  "--hh-color-on-primary",
  "--hh-color-secondary",
  "--hh-color-on-secondary",
  "--hh-color-border",
  "--hh-color-focus-ring",
  "--hh-font-family",
  "--hh-font-size-base",
  "--hh-space-unit",
  "--hh-radius",
  "--hh-border-width",
];

const NAMED_COLOURS = [
  "black", "white", "red", "green", "blue", "yellow", "orange", "purple", "pink", "brown",
  "gray", "grey", "silver", "gold", "navy", "teal", "aqua", "cyan", "magenta", "lime",
  "maroon", "olive", "fuchsia", "indigo", "violet", "crimson", "coral", "salmon", "tan",
  "beige", "ivory", "khaki", "lavender", "turquoise", "tomato", "orchid", "plum", "azure",
];

describe("ui.css", () => {
  test("the .hh-root block defines the fifteen Theme_Properties", () => {
    const root = blocks.filter((b) => b.selector === ".hh-root");
    expect(root).toHaveLength(1);
    for (const name of THEME_PROPERTIES) {
      expect(root[0].body).toMatch(new RegExp(`${name}\\s*:\\s*[^;]+;`));
    }
  });

  test("a :focus-visible block has outline width and offset of at least 2px", () => {
    const focus = blocks.filter((b) => b.selector.includes(":focus-visible"));
    expect(focus.length).toBeGreaterThan(0);
    const ok = focus.some((b) => {
      const outline = /outline\s*:\s*(\d+(?:\.\d+)?)px\b/.exec(b.body);
      const offset = /outline-offset\s*:\s*(\d+(?:\.\d+)?)px\b/.exec(b.body);
      return outline !== null && offset !== null && Number(outline[1]) >= 2 && Number(offset[1]) >= 2;
    });
    expect(ok).toBe(true);
  });

  test("no literal colour outside .hh-root", () => {
    const others = blocks.filter((b) => b.selector !== ".hh-root");
    expect(others.length).toBeGreaterThan(0);
    for (const b of others) {
      for (const decl of b.body.split(";")) {
        const colon = decl.indexOf(":");
        if (colon < 0) continue;
        const value = decl.slice(colon + 1).replace(/var\([^)]*\)/g, "");
        expect(value, `${b.selector}: ${decl.trim()}`).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
        const words = value.toLowerCase().match(/[a-z]+/g) ?? [];
        for (const word of words) {
          expect(NAMED_COLOURS, `${b.selector}: ${decl.trim()}`).not.toContain(word);
        }
      }
    }
  });

  test("no outline removal, animation, transition or keyframes", () => {
    expect(css).not.toMatch(/outline\s*:\s*(none|0)\b/);
    expect(css).not.toMatch(/animation|transition|@keyframes/);
    expect(css).not.toMatch(/\sstyle\s*=/);
  });
});
