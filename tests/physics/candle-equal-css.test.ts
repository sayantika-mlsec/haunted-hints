import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 10.27 (Requirement 103.5, overrides 18.2 and 40.4 for the Physics Practise Card only).
// jsdom has no layout, so the CSS text is read.
//
// Hand-worked: 1.375rem x 2.75rem is 22px x 44px at 16px per rem (1.375 x 16 = 22; 2.75 x 16 = 44),
// the 22 by 44 shape of the candle image (viewBox 0 0 22 44).
// Specificity: `.hh-physics-practise .hh-candles .hh-candle` has 3 classes (0,3,0).
// `.hh-candle:nth-child(n + 8)` has 1 class + 1 pseudo-class = 2 (0,2,0), so the Physics rule wins at every position.

const theme = cssBlocks(readTextFile("../../skeleton/theme.css", import.meta.url));
const physics = cssBlocks(readTextFile("../../apps/physics/src/physics.css", import.meta.url));

function declarations(blocks: typeof theme, selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.selector === selector && x.media === null)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("equal candles in the Physics Practise Card", () => {
  test("every candle is 1.375rem by 2.75rem", () => {
    const d = declarations(physics, ".hh-physics-practise .hh-candles .hh-candle");
    expect(d.get("width")).toBe("1.375rem");
    expect(d.get("height")).toBe("2.75rem");
  });

  test("the size rule is scoped to the Practise Card and has three classes", () => {
    const sized = physics.filter((b) => b.selector.includes(".hh-candle") && /(^|;|\s)width\s*:/.test(b.body));
    expect(sized.length).toBeGreaterThan(0);
    for (const b of sized) {
      expect(b.selector.startsWith(".hh-physics-practise "), b.selector).toBe(true);
      expect((b.selector.match(/\.hh-[a-z-]+/g) ?? []).length, b.selector).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("growing candles stay in theme.css", () => {
  const rules: Array<[string, string, string]> = [
    [".hh-candle:nth-child(2)", "1.375rem", "2.475rem"],
    [".hh-candle:nth-child(3)", "1.5rem", "2.7rem"],
    [".hh-candle:nth-child(4)", "1.625rem", "2.925rem"],
    [".hh-candle:nth-child(5)", "1.75rem", "3.15rem"],
    [".hh-candle:nth-child(6)", "1.875rem", "3.375rem"],
    [".hh-candle:nth-child(7)", "2rem", "3.6rem"],
    [".hh-candle:nth-child(n + 8)", "2.125rem", "3.825rem"],
  ];
  test.each(rules)("%s is still %s by %s", (selector, width, height) => {
    const d = declarations(theme, selector);
    expect(d.get("width")).toBe(width);
    expect(d.get("height")).toBe(height);
  });
});
