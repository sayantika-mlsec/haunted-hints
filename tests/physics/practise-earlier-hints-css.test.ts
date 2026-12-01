import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 168: each earlier hint is a small quiet box below the current hint. The CSS text is read.
//
// Hand-worked: padding is calc(var(--hh-space-unit) / 2) var(--hh-space-unit) = 0.25rem 0.5rem = 4px 8px at a 16px root.
// Text size 0.875rem = 14px. Border 1px (--hh-border-thin). Radius 0.875rem = 14px (--hh-radius-box).
// The row is flex with wrap: the lantern is the first child (HintGhost), then level, label and text. The text takes
// 100% of the row, so it starts on the line below the lantern and level, and on a narrow Card it wraps instead of being cut off.
const css = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const blocks = cssBlocks(css);
const parts = readTextFile("../../skeleton/src/ui/practise-parts.tsx", import.meta.url);

function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.media === null && x.selector === selector)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("earlier hints (Requirement 168)", () => {
  const box = declarations(".hh-physics-practise .hh-feedback__earlier-hint");
  test("a quiet box: muted text, thin panel border, box radius, small padding and size", () => {
    expect(box.get("color")).toBe("var(--hh-color-muted-text)");
    expect(box.get("border")).toBe("var(--hh-border-thin) solid var(--hh-color-panel-border)");
    expect(box.get("border-radius")).toBe("var(--hh-radius-box)");
    expect(box.get("padding")).toBe("calc(var(--hh-space-unit) / 2) var(--hh-space-unit)");
    expect(box.get("font-size")).toBe("0.875rem");
  });
  test("one wrapping row, with long words allowed to break", () => {
    expect(box.get("display")).toBe("flex");
    expect(box.get("flex-wrap")).toBe("wrap");
    expect(box.get("overflow-wrap")).toBe("anywhere");
    expect(declarations(".hh-physics-practise .hh-feedback__earlier-hint .hh-feedback__earlier-text").get("flex")).toBe("1 1 100%");
  });
  test("nothing is hidden, clipped or clamped, and there is no order, transition or -reverse", () => {
    for (const b of blocks.filter((x) => x.selector.includes("hh-feedback__earlier"))) {
      for (const [p, v] of declarationsOf(b.body)) {
        expect(p, b.selector).not.toMatch(/^(overflow|overflow-x|overflow-y|text-overflow|line-clamp|-webkit-line-clamp|transition|width|height|max-height)$/);
        if (b.selector.endsWith("hh-feedback__earlier")) continue;
        expect(p, b.selector).not.toBe("order");
        if (p === "display") expect(v, b.selector).not.toBe("none");
        if (p === "visibility") expect(v, b.selector).not.toBe("hidden");
        if (p === "opacity") expect(v, b.selector).not.toBe("0");
        expect(v, b.selector).not.toContain("-reverse");
      }
    }
  });
  test("the place below the hint box stays: earlier is order 3, the hint box is order 2", () => {
    expect(declarations(".hh-physics-practise .hh-feedback__earlier").get("order")).toBe("3");
    expect(declarations(".hh-physics-practise .hh-feedback__hint").get("order")).toBe("2");
  });
  test("the class names are unchanged and the order is lantern, level, label, text", () => {
    const row = parts.slice(parts.indexOf('className="hh-feedback__earlier-hint"'));
    const lantern = row.indexOf("<HintGhost");
    const label = row.indexOf("hh-feedback__earlier-label");
    const text = row.indexOf("hh-feedback__earlier-text");
    const level = row.indexOf("hh-feedback__earlier-level");
    expect(lantern).toBeGreaterThan(-1);
    expect(level).toBeGreaterThan(lantern);
    expect(label).toBeGreaterThan(level);
    expect(text).toBeGreaterThan(label);
  });
});
