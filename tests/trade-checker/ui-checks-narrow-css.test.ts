import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 125 put the check name on its own line at 40rem or less.
// Changed under Requirement 139.9: that block is deleted. The value stays on one line,
// and the name wraps inside its own track.
// Hand-worked: 400px wide page, Card row about 330px, panel padding 2 x 18 = 36px, so the row is about 294px.
// Glyph 14px + gap 8px + value "30.00% / 50.00%" about 120px + gap 8px = 150px, leaving about 144px for the name.
// A long Bengali name wraps inside those 144px and cannot reach the value.
const text = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(text);
const checkRules = (media: string | null) =>
  blocks.filter((b) => b.media === media && /^\.trade-check(\s|$|-)/.test(b.selector));
const decl = (selector: string) =>
  declarationsOf(checkRules(null).find((b) => b.selector === selector)?.body ?? "");

describe("Checks list rows at narrow width (Requirement 139.9)", () => {
  it("has no narrow block for the checks rules", () => {
    expect(blocks.filter((b) => b.media !== null && /^\.trade-check/.test(b.selector))).toEqual([]);
    // Only the tab bar keeps a 40rem block now.
    expect((text.match(/@media \(max-width: 40rem\)/g) ?? []).length).toBe(1);
  });

  it("keeps one layout at every width: glyph 1, name 2, value 3, limit 4, one template", () => {
    expect((text.match(/--hh-checks-columns\s*:/g) ?? []).length).toBe(1);
    const get = (s: string, p: string) => decl(s).find(([k]) => k === p)?.[1];
    expect(get(".trade-check", "grid-template-columns")).toBe("subgrid");
    expect(get(".trade-check > .trade-check-mark > .trade-check-glyph", "grid-column")).toBe("1");
    expect(get(".trade-check > .trade-check-name", "grid-column")).toBe("2");
    expect(get(".trade-check > .trade-check-name", "min-width")).toBe("0");
    expect(get(".trade-check > .trade-check-value", "grid-column")).toBe("3");
    expect(get(".trade-check > .trade-check-value", "white-space")).toBe("nowrap");
    expect(get(".trade-check > .trade-check-limit", "grid-column")).toBe("4");
    expect(get(".trade-check > .trade-check-limit", "white-space")).toBe("nowrap");
  });

  it("uses no order property and no reverse direction in the checks rules", () => {
    for (const b of blocks.filter((x) => /^\.trade-check/.test(x.selector))) {
      for (const [prop, value] of declarationsOf(b.body)) {
        expect(prop).not.toBe("order");
        expect(value).not.toContain("-reverse");
      }
    }
  });
});
