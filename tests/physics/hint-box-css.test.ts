import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 9.40: a larger lantern, and the box on the current hint only. jsdom has no layout, so the CSS text is read.
//
// Hand-worked (task 10.30, Requirement 107): the lantern artwork is 56 by 76 units, and 16 units make 1rem,
// so 56 / 16 = 3.5rem wide and 76 / 16 = 4.75rem high. (Task 9.40 had 4.5rem by 4.5rem.)
// The earlier-hint lanterns come from theme.css and are not matched by the selector below, so they keep their size.

const blocks = cssBlocks(readTextFile("../../apps/physics/src/physics.css", import.meta.url));

function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.selector === selector && x.media === null)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

const REGION = ".hh-physics-practise .hh-feedback:not(:empty)";
const BOXED = [
  ".hh-physics-practise .hh-feedback__hint",
  ".hh-physics-practise .hh-feedback__misconception",
  ".hh-physics-practise .hh-feedback__message",
];

describe("Physics current-hint lantern", () => {
  test("is 3.5rem wide and 4.75rem high, under the exact selector", () => {
    const d = declarations(".hh-physics-practise .hh-feedback__hint .hh-ghost");
    expect(d.get("width")).toBe("3.5rem");
    expect(d.get("height")).toBe("4.75rem");
  });

  test("the earlier hints get no Physics lantern size", () => {
    const sized = blocks.filter((b) => b.selector.includes("hh-feedback__earlier") && /(^|;|\s)(width|height)\s*:/.test(b.body));
    expect(sized).toEqual([]);
  });
});

describe("Physics feedback box placement", () => {
  test("the non-empty region itself draws no border, background or padding", () => {
    const d = declarations(REGION);
    expect(d.get("border")).toBe("0");
    expect(d.get("background")).toBe("transparent");
    expect(d.get("padding")).toBe("0");
  });

  test("the current hint, the misconception and the message each carry a box", () => {
    for (const selector of BOXED) {
      const found = blocks.find((b) => b.media === null && b.selector.split(",").map((s) => s.trim()).includes(selector) && /border:\s*var\(--hh-border-width\) solid/.test(b.body));
      expect(found, selector).toBeDefined();
      const d = new Map(declarationsOf(found?.body ?? ""));
      expect(d.get("padding"), selector).toBe("var(--hh-space-unit)");
      expect(d.get("background"), selector).toBe("var(--hh-color-background)");
    }
  });

  test("the earlier hints are small quiet boxes: a thin border and padding, and no background", () => {
    // Earlier hints now carry a thin border and padding. They stay below the hint box and draw no background.
    const earlier = blocks.filter((x) => x.selector.includes("hh-feedback__earlier"));
    expect(earlier.length).toBeGreaterThan(0);
    for (const b of earlier) expect(b.body).not.toMatch(/(^|;|\s)background\s*:/);
    expect(declarations(".hh-physics-practise .hh-feedback__earlier-hint").get("border")).toBe(
      "var(--hh-border-thin) solid var(--hh-color-panel-border)",
    );
  });

  test("the region rule only applies when not empty, so an empty region keeps the shell.css reset", () => {
    expect(blocks.some((b) => b.selector === ".hh-physics-practise .hh-feedback")).toBe(false);
  });
});
