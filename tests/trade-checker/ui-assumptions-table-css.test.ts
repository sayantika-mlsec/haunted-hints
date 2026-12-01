import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";
// Requirement 196: each rate's five lines are a table of two columns at every width, read from the CSS text
// (jsdom has no layout).
// Hand-worked, 360px page: the table is about 280px wide, so the columns are 2/5 x 280 = 112px and
// 3/5 x 280 = 168px. A 60-character link does not fit in 168px, so overflow-wrap: anywhere breaks it
// inside the value column and the page does not scroll sideways.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);
function decls(selector: string, media: string | null): Map<string, string> {
  const map = new Map<string, string>();
  for (const block of blocks) {
    if (block.media !== media || block.selector.replace(/\s+/g, " ") !== selector) continue;
    for (const [property, value] of declarationsOf(block.body)) map.set(property, value);
  }
  return map;
}
describe("assumptions rate table (Requirement 196)", () => {
  it("sets two columns on a row with no width condition, so 360px has two columns", () => {
    expect(decls(".trade-assumption-line", null).get("grid-template-columns")).toBe("minmax(0, 2fr) minmax(0, 3fr)");
    const conditional = blocks.filter((b) => b.media !== null && b.selector.includes("trade-assumption-line"));
    expect(conditional).toEqual([]);
  });
  it("keeps the same columns in every row, with no per-row size from the content", () => {
    // Each row uses fr tracks that start at 0 (minmax(0, ...)), so the 2:3 split does not depend on the text.
    expect(css).not.toMatch(/\.trade-assumption-line\s*\{[^}]*grid-template-columns:\s*[^;}]*(auto|max-content|min-content)/);
  });
  it("draws a border around the table and a line between rows", () => {
    expect(decls(".trade-assumption-rate", null).get("border")).toBe("var(--hh-border-width) solid var(--hh-color-border)");
    expect(decls(".trade-assumption-line + .trade-assumption-line", null).get("border-top")).toBe(
      "var(--hh-border-width) solid var(--hh-color-border)",
    );
    // The first row has no line above it: only a row that follows another row has border-top.
    expect(decls(".trade-assumption-line", null).has("border-top")).toBe(false);
  });
  it("wraps a long label and a long link inside their own column", () => {
    expect(decls(".trade-assumption-line dt", null).get("overflow-wrap")).toBe("anywhere");
    expect(decls(".trade-assumption-line dd", null).get("overflow-wrap")).toBe("anywhere");
    expect(decls(".trade-assumption-link", null).get("overflow-wrap")).toBe("anywhere");
  });
  it("has no 40rem block for the rate lines", () => {
    expect(css).not.toMatch(/@media \(min-width: 40rem\)\s*\{\s*\.trade-assumption-line/);
  });
});
