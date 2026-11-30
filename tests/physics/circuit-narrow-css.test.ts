import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Fix B (Requirement 174): at 360px the labels were 13.9px, below the 16px floor of Requirement 17.8.
// The circuit now uses the 24px side padding of the Stage panel when the content box is below 20rem.
// jsdom has no layout, so the CSS text is read and the label size is computed by hand-worked formulas.
//
// Model (all in px):
//   Shell S = window - 32 up to 640px, window - 64 above (at most 1376).
//   One column: panel = S. Content box = panel - 50 (48px padding + 2px border).
//   Drawn width = content + 48 when content < 320, otherwise content.
//   Label height = units x drawn / 640, where 640 is the viewBox width and the base size is 32 units.
// Hand-worked:
//   360px window: S 328, content 278, drawn 278 + 48 = 326, 32 x 326 / 640 = 10432 / 640 = 16.3px.
//   401px window: S 369, content 319, drawn 319 + 48 = 367, 32 x 367 / 640 = 11744 / 640 = 18.35px.
//   402px window: S 370, content 320, drawn 320, 32 x 320 / 640 = 10240 / 640 = 16px.
//   Without the rule at 360px: 32 x 278 / 640 = 8896 / 640 = 13.9px, below 16px (the cause).

const blocks = cssBlocks(readTextFile("../../apps/physics/src/physics.css", import.meta.url));

const NARROW_QUERY = "@container (width < 20rem)";

function narrowBlocks(): typeof blocks {
  return blocks.filter((b) => b.selector === NARROW_QUERY);
}

describe("narrow circuit rule in physics.css (Requirement 174)", () => {
  test("one (width < 20rem) block holds the circuit rule with the three declarations", () => {
    const found = narrowBlocks();
    expect(found).toHaveLength(1);
    const inner = cssBlocks(found[0]?.body ?? "");
    expect(inner.map((r) => r.selector)).toEqual([".hh-physics-stage > .hh-circuit"]);
    const decls = declarationsOf(inner[0]?.body ?? "");
    expect(decls).toContainEqual(["margin-inline", "calc(var(--hh-panel-padding) * -1)"]);
    expect(decls).toContainEqual(["width", "calc(100% + var(--hh-panel-padding) * 2)"]);
    expect(decls).toContainEqual(["margin-block", "auto"]);
    expect(decls).toHaveLength(3);
  });

  test("no font-size in a (width < 20rem) block, and no !important, order, -reverse or transition in it", () => {
    for (const b of narrowBlocks()) {
      expect(b.body).not.toMatch(/font-size/);
      expect(b.body).not.toMatch(/!important|order\s*:|-reverse|transition/);
    }
  });

  test("the circuit keeps margin-block: auto in its main rule, and the narrow rule comes after it", () => {
    const main = blocks.find((b) => b.selector === ".hh-physics-stage > .hh-circuit");
    expect(declarationsOf(main?.body ?? "")).toContainEqual(["margin-block", "auto"]);
    // Same specificity (0,2,0), so the later rule wins: the query block must come after the main rule.
    expect(blocks.indexOf(narrowBlocks()[0] as (typeof blocks)[number])).toBeGreaterThan(blocks.indexOf(main as (typeof blocks)[number]));
  });
});

describe("label size at the narrow widths", () => {
  const shell = (w: number): number => Math.min(1376, w - (w <= 640 ? 32 : 64));
  const contentBox = (w: number): number => shell(w) - 50;
  const drawn = (w: number): number => (contentBox(w) < 320 ? contentBox(w) + 48 : contentBox(w));
  const label = (w: number): number => (32 * drawn(w)) / 640;

  test("360px: content 278, drawn 326, label 16.3px", () => {
    expect(contentBox(360)).toBe(278);
    expect(drawn(360)).toBe(326);
    expect(label(360)).toBeCloseTo(16.3, 10);
    // The cause: without the 48px, 32 x 278 / 640 = 13.9px.
    expect((32 * 278) / 640).toBeCloseTo(13.9, 10);
  });

  test("401px: content 319, drawn 367, label 18.35px", () => {
    expect(contentBox(401)).toBe(319);
    expect(drawn(401)).toBe(367);
    expect(label(401)).toBeCloseTo(18.35, 10);
  });

  test("402px: content 320, drawn 320, label 16px", () => {
    expect(contentBox(402)).toBe(320);
    expect(drawn(402)).toBe(320);
    expect(label(402)).toBeCloseTo(16, 10);
  });
});
