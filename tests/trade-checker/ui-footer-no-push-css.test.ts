import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 81 / task 9.55: the footer lines follow each other with the flex gap, with no right push.
const text = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(text);

describe("Trade footer line without right push (Requirement 81)", () => {
  // Hand-worked: three lines in a row with a 16px gap sit 16px apart (end of line 1 to start of line 2).
  // With no auto margin on the last line, it starts 16px after line 2, like the others.
  // When it wraps, it is the first item of a new row and starts at the same left edge as the first line.
  it("has no margin-inline-start: auto and no margin-inline-start rule on the footer lines", () => {
    const footer = blocks.filter((b) => /footer-line/.test(b.selector));
    expect(footer.length).toBeGreaterThanOrEqual(1);
    for (const b of footer) {
      expect(b.selector).not.toContain("p:last-child");
      for (const [prop, value] of declarationsOf(b.body)) {
        expect(prop).not.toBe("margin-inline-start");
        expect(value).not.toBe("auto");
        expect(prop).not.toBe("order");
        expect(value).not.toContain("-reverse");
      }
    }
    expect(text).not.toMatch(/margin-inline-start:\s*auto/);
  });

  it("has no max-width 40rem block that touches the footer lines", () => {
    const narrow = blocks.filter((b) => b.media === "(max-width: 40rem)");
    // The tab bar block stays: .trade-tabs (gap) and .trade-tab (padding).
    // Task 10.57 adds the four checks rows rules (name on its own line). None of them touches a footer line.
    expect(narrow.map((b) => b.selector).sort()).toEqual([
      ".trade-check",
      ".trade-check > .trade-check-mark",
      ".trade-check > .trade-check-name",
      ".trade-check > .trade-check-value",
      ".trade-tab",
      ".trade-tabs",
    ]);
    for (const b of narrow) expect(b.selector).not.toContain("footer");
  });

  it("keeps the flex gap that spaces the lines", () => {
    const base = blocks.find((b) => b.selector === ".trade-footer-line,\n.trade-sim-footer-line");
    expect(base).toBeDefined();
    const d = declarationsOf(base?.body ?? "");
    expect(d.find(([p]) => p === "display")?.[1]).toBe("flex");
    expect(d.find(([p]) => p === "gap")?.[1]).toContain("var(--hh-space-unit)");
  });
});
