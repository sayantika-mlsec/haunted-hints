import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 10.26 (Requirement 103.1 to 103.4, 103.6, 103.7): the candle artwork and the counter line.
// jsdom has no layout, so the CSS text is read.
//
// Hand-worked, candle size values that remain (theme.css, 5:9 shape, 0.125rem step in width):
//   base 1.25 x 2.25; nth-child(2) 1.375 x 2.475 (1.375 x 9 / 5 = 2.475); (3) 1.5 x 2.7; (4) 1.625 x 2.925;
//   (5) 1.75 x 3.15; (6) 1.875 x 3.375; (7) 2 x 3.6; (n + 8) 2.125 x 3.825 (2.125 x 9 / 5 = 3.825).
//
// Hand-worked, line layout: counter -4, step position -3, tries text -1, candles -1 (DOM order breaks the tie).
// The gap between the tries text and the candles is the column gap of the Card row, 0.625rem = 10px.
// Letter spacing 0.4px = 0.4 / 16 = 0.025rem (physics.css allows no px sizes).

const theme = cssBlocks(readTextFile("../../skeleton/theme.css", import.meta.url));
const physics = cssBlocks(readTextFile("../../apps/physics/src/physics.css", import.meta.url));

function declarations(blocks: typeof theme, selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.selector === selector && x.media === null)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

function decoded(selector: string): string {
  const image = declarations(theme, selector).get("background-image") ?? "";
  const match = /^url\("([^"]+)"\)$/.exec(image);
  expect(match, selector).not.toBeNull();
  return decodeURIComponent(match?.[1] ?? "").toLowerCase();
}

describe("candle sizes that remain (theme.css)", () => {
  const sizes: Array<[string, string, string]> = [
    [".hh-candle", "1.25rem", "2.25rem"],
    [".hh-candle:nth-child(2)", "1.375rem", "2.475rem"],
    [".hh-candle:nth-child(3)", "1.5rem", "2.7rem"],
    [".hh-candle:nth-child(4)", "1.625rem", "2.925rem"],
    [".hh-candle:nth-child(5)", "1.75rem", "3.15rem"],
    [".hh-candle:nth-child(6)", "1.875rem", "3.375rem"],
    [".hh-candle:nth-child(7)", "2rem", "3.6rem"],
    [".hh-candle:nth-child(n + 8)", "2.125rem", "3.825rem"],
  ];
  test.each(sizes)("%s is %s by %s", (selector, width, height) => {
    const d = declarations(theme, selector);
    expect(d.get("width")).toBe(width);
    expect(d.get("height")).toBe(height);
  });
});

describe("candle artwork (theme.css)", () => {
  test("a lit candle is a 22 by 44 image with a #ffc861 flame over a #f1e7d0 body", () => {
    const svg = decoded(".hh-candle--lit");
    expect(svg).toContain("viewbox='0 0 22 44'");
    expect(svg).toContain("fill='#ffc861'");
    expect(svg).toContain("fill='#f1e7d0'");
    // The flame is drawn first, so the body is painted over it.
    expect(svg.indexOf("#ffc861")).toBeLessThan(svg.indexOf("#f1e7d0"));
  });

  test("an out candle is a 22 by 44 image with a #8a8299 body and a #7d7396 smoke curve", () => {
    const svg = decoded(".hh-candle--out");
    expect(svg).toContain("viewbox='0 0 22 44'");
    expect(svg).toContain("fill='#8a8299'");
    expect(svg).toContain("stroke='#7d7396'");
  });

  test("both images are flat fills with no text", () => {
    for (const selector of [".hh-candle--lit", ".hh-candle--out"]) {
      const svg = decoded(selector);
      expect(svg, selector).not.toMatch(/opacity|gradient|filter|<text|<title|<desc/);
    }
  });
});

describe("counter and candle line (physics.css)", () => {
  const counter = declarations(physics, ".hh-physics-practise .hh-physics-problem-counter");
  const budget = declarations(physics, ".hh-physics-practise .hh-practise > .hh-budget");
  const candles = declarations(physics, ".hh-physics-practise .hh-practise > .hh-candles");

  test("the counter is 0.8125rem, uppercase, letter spaced 0.025rem and muted", () => {
    expect(counter.get("font-size")).toBe("0.8125rem");
    expect(counter.get("text-transform")).toBe("uppercase");
    expect(counter.get("letter-spacing")).toBe("0.025rem");
    expect(counter.get("color")).toBe("var(--hh-color-muted-text)");
  });

  test("the counter is at the left and the tries text and candles at the right of one line", () => {
    // Counter -4 comes before tries text -1 and candles -1.
    expect(Number(counter.get("order"))).toBeLessThan(Number(budget.get("order")));
    expect(candles.get("order")).toBe(budget.get("order"));
    expect(budget.get("margin-inline-start")).toBe("auto");
  });

  test("the gap is 0.625rem and the tries text and candles are aligned at the base", () => {
    expect(declarations(physics, ".hh-physics-practise").get("column-gap")).toBe("0.625rem");
    expect(budget.get("align-self")).toBe("flex-end");
    expect(candles.get("align-self")).toBe("flex-end");
  });

  test("the line wraps by Requirement 49: the card row wraps and a break item sits below 42rem", () => {
    expect(declarations(physics, ".hh-physics-practise").get("flex-wrap")).toBe("wrap");
    const query = physics.find((b) => b.selector.startsWith("@container") && b.selector.includes("42rem"));
    expect(query).toBeDefined();
  });
});
