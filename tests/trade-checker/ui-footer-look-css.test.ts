import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 113: the footer look. The CSS text is read, because jsdom has no layout.
const text = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(text);

function value(selector: string, prop: string): string | undefined {
  const block = blocks.find((b) => b.selector === selector);
  return declarationsOf(block?.body ?? "").find(([p]) => p === prop)?.[1];
}

const REGION = ".trade-footer,\n.trade-sim-footer";
const LINE = ".trade-footer-line,\n.trade-sim-footer-line";

describe("Trade footer look (Requirement 113)", () => {
  // Hand-worked: 0.75rem × 16px per rem = 12px text. The gap 0.5rem × 16px = 8px.
  it("sets the footer text to 0.75rem in the faint token (113.1)", () => {
    expect(value(REGION, "font-size")).toBe("0.75rem");
    expect(value(REGION, "color")).toBe("var(--hh-color-faint)");
  });

  // Hand-worked: three lines in a row with an 8px gap sit 8px apart (end of line 1 to start of line 2).
  // The last line ("Not investment advice") starts 8px after line 2, like the others.
  // When it wraps, it is the first item of a new row and starts at the same left edge as line 1.
  it("wraps the lines with a gap of var(--hh-space-unit), 0.5rem = 8px (113.2)", () => {
    expect(value(LINE, "display")).toBe("flex");
    expect(value(LINE, "flex-wrap")).toBe("wrap");
    expect(value(LINE, "gap")).toBe("var(--hh-space-unit)");
    expect(value(LINE, "justify-content")).toBe("flex-start");
  });

  it("has no right push on the footer lines (113.4)", () => {
    const footer = blocks.filter((b) => /footer/.test(b.selector));
    expect(footer.length).toBeGreaterThanOrEqual(2);
    for (const b of footer) {
      expect(b.selector).not.toContain("last-child");
      for (const [prop, val] of declarationsOf(b.body)) {
        expect(prop).not.toBe("margin-inline-start");
        expect(prop).not.toBe("margin-left");
        expect(prop).not.toBe("order");
        expect(val).not.toBe("auto");
        // Changed in task 11.13 (Requirement 142.1): "space-between" is now allowed, because the first Check footer line uses it.
        expect(val).not.toMatch(/space-around|space-evenly|flex-end|-reverse/);
      }
    }
    expect(text).not.toMatch(/margin-inline-start:\s*auto/);
    expect(text).not.toMatch(/margin-left:\s*auto/);
  });
});
