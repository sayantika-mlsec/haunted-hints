import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 169: the progress steps are pills, with joining lines only from 90rem. The CSS text is read.
//
// Hand-worked: the pill radius token is 999px (a radius larger than half the height, so the ends are round).
// The steps gap is --hh-space-unit = 0.5rem = 8px, so a joiner 0.5rem wide fills the gap between two pills.
// 90rem x 16px = 1440px, the width from which skeleton/shell.css keeps the nav on one line, so below 1440px no joiner exists.
const css = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const blocks = cssBlocks(css);
const header = readTextFile("../../apps/physics/src/header/physics-header.tsx", import.meta.url);

function declarations(selector: string, media: string | null = null): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.media === media && x.selector === selector)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("progress step pills (Requirement 169)", () => {
  test("every item is a pill and has no double or dashed border", () => {
    const item = declarations(".hh-physics-steps__item");
    expect(item.get("border-radius")).toBe("var(--hh-physics-pill-radius)");
    expect(/--hh-physics-pill-radius:\s*999px;/.test(css)).toBe(true);
    for (const b of blocks.filter((x) => x.selector.startsWith(".hh-physics-steps__item"))) {
      expect(b.body, b.selector).not.toMatch(/double|dashed/);
    }
  });
  test("done: green text (the tick inherits it) on a quiet outline", () => {
    const done = declarations(".hh-physics-steps__item--done");
    expect(done.get("color")).toBe("var(--hh-color-correct)");
    expect(done.get("border-color")).toBe("var(--hh-color-border)");
    expect(declarations(".hh-physics-steps__check").has("color")).toBe(false);
  });
  test("current: orange fill, dark button text, bold", () => {
    const current = declarations(".hh-physics-steps__item--current");
    expect(current.get("background")).toBe("var(--hh-color-primary)");
    expect(current.get("color")).toBe("var(--hh-color-button-text)");
    expect(current.get("font-weight")).toBe("bold");
  });
  test("upcoming: muted outline and muted text", () => {
    const upcoming = declarations(".hh-physics-steps__item--upcoming");
    expect(upcoming.get("border-color")).toBe("var(--hh-color-control-border)");
    expect(upcoming.get("color")).toBe("var(--hh-color-muted-text)");
  });
  test("the joiner is an empty generated box and exists only from 90rem", () => {
    const joiner = ".hh-physics-steps__item + .hh-physics-steps__item::before";
    expect(blocks.some((b) => b.selector === joiner && b.media === null)).toBe(false);
    const wide = declarations(joiner, "(min-width: 90rem)");
    expect(wide.get("content")).toBe('""');
    expect(wide.get("inline-size")).toBe("var(--hh-space-unit)");
    expect(wide.get("border-block-start")).toBe("var(--hh-border-thin) solid var(--hh-color-border)");
    expect(wide.get("position")).toBe("absolute");
    // Offset by one gap (0.5rem = 8px) towards the previous pill.
    expect(wide.get("inset-inline-start")).toBe("calc(var(--hh-space-unit) * -1)");
    expect(declarations(".hh-physics-steps__item", "(min-width: 90rem)").get("position")).toBe("relative");
  });
  test("no order, no -reverse, no transition in the step rules", () => {
    for (const b of blocks.filter((x) => x.selector.startsWith(".hh-physics-steps"))) {
      const names = declarationsOf(b.body).map(([p]) => p);
      expect(names, b.selector).not.toContain("order");
      expect(names, b.selector).not.toContain("transition");
      expect(b.body, b.selector).not.toContain("-reverse");
    }
  });
  test("the markup keeps aria-current and the tick's accessible name", () => {
    expect(header).toContain('aria-current={status === "current" ? "step" : undefined}');
    expect(header).toContain('role="img" aria-label={t(KEYS.header.stepDone)}');
  });
});
