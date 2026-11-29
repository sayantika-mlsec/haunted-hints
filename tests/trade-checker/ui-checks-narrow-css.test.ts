import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 125 / task 10.57: at 40rem or less the check name takes the full first line.
// Hand-worked: 400px wide page, Card row about 330px.
// Row 1: the name takes the full width, so a long (Bengali) label wraps inside it and cannot reach the value.
// Row 2: the value "30.00% / 50.00%" takes about 120px in tracks 1 to 2, and the mark "Pass" about 60px in track 3.
// 120 + 60 = 180, which is at most 330, so nothing overlaps.
const text = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(text);
const NARROW = "(max-width: 40rem)";
const checkRules = (media: string | null) =>
  blocks.filter((b) => b.media === media && /^\.trade-check(\s|$)/.test(b.selector));
const decl = (selector: string, media: string | null) =>
  declarationsOf(checkRules(media).find((b) => b.selector === selector)?.body ?? "");

describe("Checks list rows at narrow width (Requirement 125)", () => {
  it("has exactly one 40rem block set, with the four checks rules and their exact values", () => {
    const narrow = checkRules(NARROW);
    expect(narrow.map((b) => b.selector)).toEqual([
      ".trade-check",
      ".trade-check > .trade-check-name",
      ".trade-check > .trade-check-value",
      ".trade-check > .trade-check-mark",
    ]);
    expect(decl(".trade-check", NARROW)).toEqual([["row-gap", "calc(var(--hh-space-unit) / 2)"]]);
    expect(decl(".trade-check > .trade-check-name", NARROW)).toEqual([
      ["grid-column", "1 / -1"],
      ["min-width", "0"],
      ["overflow-wrap", "anywhere"],
    ]);
    expect(decl(".trade-check > .trade-check-value", NARROW)).toEqual([
      ["grid-column", "1 / 3"],
      ["grid-row", "2"],
      ["text-align", "start"],
    ]);
    expect(decl(".trade-check > .trade-check-mark", NARROW)).toEqual([["grid-row", "2"]]);
    expect((text.match(/@media \(max-width: 40rem\)/g) ?? []).length).toBe(2); // tab bar block and this one
  });

  it("keeps the wide layout: template declared once, name 1/1, value 2/1, mark 3/1", () => {
    expect((text.match(/--hh-checks-columns\s*:/g) ?? []).length).toBe(1);
    const get = (s: string, p: string) => decl(s, null).find(([k]) => k === p)?.[1];
    expect(get(".trade-check", "grid-template-columns")).toBe("subgrid");
    expect(get(".trade-check", "row-gap")).toBe("0");
    expect(get(".trade-check > .trade-check-name", "grid-column")).toBe("1");
    expect(get(".trade-check > .trade-check-name", "grid-row")).toBe("1");
    expect(get(".trade-check > .trade-check-value", "grid-column")).toBe("2");
    expect(get(".trade-check > .trade-check-value", "grid-row")).toBe("1");
    expect(get(".trade-check > .trade-check-mark", "grid-column")).toBe("3");
    expect(get(".trade-check > .trade-check-mark", "grid-row")).toBe("1");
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
