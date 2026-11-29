import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Task 9.39: the Header title wraps and the Card boxes stay inside the panel. jsdom has no layout, so the CSS text is read.
//
// Hand-worked, title at 360px: the row is 360 - 2 x 16 = 328px wide. A Bengali title of 30 characters at about 12px each is 360px,
// wider than the row. white-space: normal breaks it at spaces and overflow-wrap: anywhere breaks a long word, so no line is cut.
//
// Hand-worked, Card box width: a full-width box (flex-basis 100%) with 8px padding and a 4px left border is 100% + 8 + 4 wide when box-sizing is content-box,
// so it reaches 12px past the panel's inner padding. With box-sizing: border-box it is exactly 100%.
//
// Hand-worked, top row order: counter -4, step position -3, line break -2, tries text -1, candles -1, givens 1.
// Ascending order gives: counter, step position, [break], tries text, candles, givens. Left group first, right group second.

const shell = cssBlocks(readTextFile("../skeleton/shell.css", import.meta.url));
const physicsText = readTextFile("../apps/physics/src/physics.css", import.meta.url);
const physics = cssBlocks(physicsText);

function declarations(blocks: typeof shell, selector: string, media: string | null = null): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.selector === selector && x.media === media)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("Header fit (shell.css)", () => {
  for (const selector of [".hh-shell__title", ".hh-shell__brand", ".hh-shell__subtitle"]) {
    test(`${selector} wraps at spaces and inside long words`, () => {
      const d = declarations(shell, selector);
      expect(d.get("white-space")).toBe("normal");
      expect(d.get("overflow-wrap")).toBe("anywhere");
      expect(d.get("min-width")).toBe("0");
    });
  }

  test("the brand cell may shrink and never grows past its row", () => {
    const d = declarations(shell, ".hh-shell__brand");
    // flex: 0 1 auto = no grow, shrink 1, basis auto.
    expect(d.get("flex")).toBe("0 1 auto");
    expect(d.get("max-width")).toBe("100%");
  });

  test("from 90rem (1440px) the header is one row, and the moon and toggles keep their size", () => {
    const wide = declarations(shell, ".hh-shell__header", "(min-width: 90rem)");
    expect(wide.get("flex-wrap")).toBe("nowrap");
    expect(declarations(shell, ".hh-shell__moon").get("flex")).toBe("0 0 auto");
    expect(declarations(shell, ".hh-shell__toggles", "(min-width: 90rem)").get("flex")).toBe("0 0 auto");
  });
});

// Task 9.11 (Requirement 50): at 1440px the nav keeps its content width and does not wrap, and the brand cell shrinks.
// Hand-worked: the nav is flex 1 1 auto with min-width: auto, so it cannot shrink below its content (four buttons on one line);
// the brand is flex 0 1 auto with min-width 0, so the row's shortfall comes out of the brand.
describe("Nav stays on one line from 90rem (shell.css)", () => {
  const wide = (selector: string) => declarations(shell, selector, "(min-width: 90rem)");

  test("the nav does not wrap and cannot shrink below its content", () => {
    const d = wide(".hh-shell__nav");
    expect(d.get("flex-wrap")).toBe("nowrap");
    expect(d.get("white-space")).toBe("nowrap");
    expect(d.get("min-width")).toBe("auto");
    expect(declarations(shell, ".hh-shell__brand").get("min-width")).toBe("0");
  });

  test("lists and buttons inside the nav stay on one line", () => {
    const d = wide(".hh-shell__nav :is(div, ol, ul, li, button)");
    expect(d.get("flex-wrap")).toBe("nowrap");
    expect(d.get("white-space")).toBe("nowrap");
  });
});

describe("Card box widths (physics.css)", () => {
  test("every box in the Card counts its padding and border inside its width", () => {
    const rule = physics.find((b) => b.selector.includes(".hh-physics-practise *") && /box-sizing\s*:\s*border-box/.test(b.body));
    expect(rule).toBeDefined();
  });

  test("a full-width Card item may not grow past the panel", () => {
    const d = declarations(physics, ".hh-physics-practise > *,\n.hh-physics-practise .hh-practise > *");
    expect(d.get("flex")).toBe("0 0 100%");
    expect(d.get("min-width")).toBe("0");
    expect(d.get("max-width")).toBe("100%");
  });

  test("long words in the Card break instead of being cut off", () => {
    expect(declarations(physics, ".hh-physics-practise").get("overflow-wrap")).toBe("anywhere");
  });

  test("the Card has no fixed width, no clipping and no inline size on its boxes", () => {
    for (const b of physics.filter((x) => x.selector.startsWith(".hh-physics-practise"))) {
      const names = declarationsOf(b.body).map(([p]) => p);
      for (const p of ["width", "overflow", "overflow-x", "overflow-y", "text-overflow"]) {
        // The clipped h2 is the one allowed overflow rule.
        if (b.selector === ".hh-physics-practise .hh-practise > h2") continue;
        // The current hint's lantern is a 3.5rem by 4.75rem decorative icon, not a text box.
        if (b.selector === ".hh-physics-practise .hh-feedback__hint .hh-ghost" && p === "width") continue;
        if (b.selector === ".hh-physics-practise .hh-candles .hh-candle" && p === "width") continue;
        expect(names, `${b.selector} ${p}`).not.toContain(p);
      }
    }
  });
});

describe("Card top row groups (physics.css)", () => {
  const order = (selector: string): number => Number(declarations(physics, selector).get("order"));

  test("counter, step position, tries text and candles read in that order, all before the givens", () => {
    const counter = order(".hh-physics-practise .hh-physics-problem-counter");
    const step = order(".hh-physics-practise .hh-practise > .hh-step-position");
    const budget = order(".hh-physics-practise .hh-practise > .hh-budget");
    const candles = order(".hh-physics-practise .hh-practise > .hh-candles");
    const givens = order(".hh-physics-practise .hh-practise > h3.hh-subheading:nth-of-type(2),\n.hh-physics-practise .hh-practise > ul:nth-of-type(2)");
    expect(counter).toBeLessThan(step);
    expect(step).toBeLessThan(budget);
    // The tries text comes before the candles in the page, so a tie keeps that order.
    expect(budget).toBe(candles);
    expect(candles).toBeLessThan(givens);
  });

  test("in a narrow Card a full-width empty item breaks the row between the two groups", () => {
    const query = physics.find((b) => b.selector.startsWith("@container") && b.selector.includes("42rem"));
    expect(query).toBeDefined();
    const inner = cssBlocks(query?.body ?? "");
    const brk = declarations(inner, ".hh-physics-practise::before");
    expect(brk.get("content")).toBe('""');
    expect(brk.get("flex")).toBe("0 0 100%");
    expect(brk.get("height")).toBe("0");
    const step = order(".hh-physics-practise .hh-practise > .hh-step-position");
    const budget = order(".hh-physics-practise .hh-practise > .hh-budget");
    // The break sits between the step position (-3) and the tries text (-1).
    expect(Number(brk.get("order"))).toBeGreaterThan(step);
    expect(Number(brk.get("order"))).toBeLessThan(budget);
  });

  test("the Card is the query container", () => {
    expect(declarations(physics, ".hh-shell__card").get("container-type")).toBe("inline-size");
  });
});
