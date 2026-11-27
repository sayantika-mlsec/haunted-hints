import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("apps/trade-checker/ui/trade-checker.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

const escapeSelector = (selector: string): string => selector.replace(/[.*+?^${}()|[\]\\>]/g, "\\$&");

/** The body of the rule with exactly this selector list, at the top level or inside any block. */
const rule = (selector: string, source: string = css): string => {
  const match = new RegExp(`(?:^|[{}])\\s*${escapeSelector(selector)}\\s*\\{([^}]*)\\}`).exec(source);
  return match?.[1] ?? "";
};

/** The text inside the braces of the first at-rule that starts with this prelude. */
const block = (prelude: string): string => {
  const start = css.indexOf(prelude);
  if (start < 0) return "";
  let depth = 0;
  for (let i = css.indexOf("{", start); i < css.length; i += 1) {
    if (css[i] === "{") depth += 1;
    if (css[i] === "}") {
      depth -= 1;
      if (depth === 0) return css.slice(css.indexOf("{", start) + 1, i);
    }
  }
  return "";
};

const ladderRules = (): string =>
  [
    ".trade-ladder-checks",
    ".trade-ladder-list",
    ".trade-ladder-rung",
    ".trade-ladder-rung .trade-currency,\n.trade-ladder-rung .trade-number",
    ".trade-ladder-rung > .trade-ladder-name",
    ".trade-ladder-rung > .trade-currency",
    ".trade-ladder-rung > .trade-number",
    ".trade-ladder-rung > .trade-ladder-result",
  ]
    .map((s) => rule(s))
    .join("\n") + block("@container (max-width: 40rem)");

describe("price ladder aligned columns", () => {
  // Hand-worked: a rung "Target / 135000.00 / +…" fills the name, price and result columns in order.
  // The list has four content-sized tracks: 1 name, 2 currency symbol, 3 number, 4 result. Each rung is a subgrid
  // over all four, so "Target", "₹", "135000.00" and "Profit after costs ₹…" land in tracks 1, 2, 3 and 4 on every
  // rung and the tracks grow to the widest value (up to 10000000.00). At 360px the Card is under 40rem, the list drops
  // to three tracks, and the result moves to row 2 of the rung, spanning all tracks, so it sits under the price.
  it("places the ladder above the Checks list, each at the full Card width", () => {
    const wrap = rule(".trade-ladder-checks");
    expect(wrap).toMatch(/display:\s*grid/);
    expect(wrap).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(wrap).not.toMatch(/auto-fit|auto-fill|repeat\(/);
    expect(css).not.toMatch(/14rem/);
  });

  // Fix (second hand check): with four "auto" tracks the free width was shared, so "₹" drifted far from its number.
  // Now the name track is minmax(0, 1fr) and takes ALL free width; symbol, number and result are max-content.
  // Hand-worked at 600px wide: "₹" is 1ch-ish, "135000.00" about 9ch, so the symbol track is only as wide as "₹"
  // and the number track only as wide as the widest number. The rest goes to the name, so "₹" sits directly before "135000.00".
  it("gives only the name track the free space; the other tracks are max-content", () => {
    const list = rule(".trade-ladder-list");
    expect(list).toMatch(
      /--hh-ladder-columns:\s*minmax\(0,\s*1fr\) max-content max-content max-content\s*;/,
    );
    const narrow = rule(".trade-ladder-list", block("@container (max-width: 40rem)"));
    expect(narrow).toMatch(/--hh-ladder-columns:\s*minmax\(0,\s*1fr\) max-content max-content\s*;/);
  });

  it("uses no fixed track widths", () => {
    const list = rule(".trade-ladder-list");
    expect(list).toMatch(/--hh-ladder-columns:/);
    expect(list).toMatch(/display:\s*grid/);
    expect(list).toMatch(/grid-template-columns:\s*var\(--hh-ladder-columns\)/);
    const tracks = [...(list + block("@container (max-width: 40rem)")).matchAll(/--hh-ladder-columns:([^;]*);/g)];
    expect(tracks.length).toBe(2);
    for (const [, value] of tracks) {
      expect(value).not.toMatch(/\d(rem|px|em|%)|calc|fit-content/);
      expect(value.replace(/minmax\(0,\s*1fr\)/, "")).not.toMatch(/\d|minmax|fr/);
    }
  });

  it("aligns every rung by subgrid and places the cells in order", () => {
    const rung = rule(".trade-ladder-rung");
    expect(rung).toMatch(/display:\s*grid/);
    expect(rung).toMatch(/grid-column:\s*1 \/ -1/);
    expect(rung).toMatch(/grid-template-columns:\s*subgrid/);
    expect(rule(".trade-ladder-rung > .trade-ladder-name")).toMatch(/grid-column:\s*1\b/);
    expect(rule(".trade-ladder-rung > .trade-currency")).toMatch(/grid-column:\s*2\b/);
    expect(rule(".trade-ladder-rung > .trade-number")).toMatch(/grid-column:\s*3\b/);
    expect(rule(".trade-ladder-rung > .trade-ladder-result")).toMatch(/grid-column:\s*4\b/);
  });

  it("right-aligns the price and result cells with tabular digits", () => {
    for (const selector of [".trade-ladder-rung > .trade-number", ".trade-ladder-rung > .trade-ladder-result"]) {
      const body = rule(selector);
      expect(body).toMatch(/text-align:\s*right/);
      expect(body).toMatch(/font-variant-numeric:\s*tabular-nums/);
    }
  });

  it("keeps each value on one line", () => {
    const body = rule(".trade-ladder-rung .trade-currency,\n.trade-ladder-rung .trade-number");
    expect(body).toMatch(/white-space:\s*nowrap/);
  });

  it("moves the result under the price in a narrow Card, by grid placement", () => {
    const narrow = block("@container (max-width: 40rem)");
    expect(narrow).toMatch(/--hh-ladder-columns:\s*minmax\(0,\s*1fr\) max-content max-content\s*;/);
    const result = rule(".trade-ladder-rung > .trade-ladder-result", narrow);
    expect(result).toMatch(/grid-column:\s*1 \/ -1/);
    expect(result).toMatch(/grid-row:\s*2\b/);
  });

  // Hand-worked at 360px: the Card is under 40rem, so the rung has two lines. Line 1: "Target" starts at the left
  // edge (track 1), price right-aligned at the right. Line 2: the result "+18.40" spans all tracks and is
  // start-aligned with no margin or padding, so it starts at the same left edge as "Target".
  it("left-aligns the result with the rung name in the narrow layout only", () => {
    const narrow = rule(".trade-ladder-rung > .trade-ladder-result", block("@container (max-width: 40rem)"));
    expect(narrow).toMatch(/text-align:\s*(left|start)/);
    expect(narrow).toMatch(/justify-self:\s*start/);
    expect(narrow).toMatch(/margin:\s*0\s*;/);
    expect(narrow).toMatch(/padding:\s*0\s*;/);
    expect(narrow).not.toMatch(/text-align:\s*right/);
    // Wide layout unchanged: result and price stay right-aligned.
    const wideResult = rule(".trade-ladder-rung > .trade-ladder-result");
    expect(wideResult).toMatch(/text-align:\s*right/);
    expect(wideResult).not.toMatch(/justify-self/);
    expect(rule(".trade-ladder-rung > .trade-number")).toMatch(/text-align:\s*right/);
    // The name has no offset, so both start at the rung's left edge.
    expect(rule(".trade-ladder-rung > .trade-ladder-name")).not.toMatch(/margin|padding/);
  });

  it("uses no order property and no reverse direction in the ladder rules", () => {
    const rules = ladderRules();
    expect(rules).not.toBe("");
    expect(rules).not.toMatch(/\border\s*:/);
    expect(rules).not.toMatch(/-reverse/);
  });

  it("adds no glyph to the ladder", () => {
    expect(css).not.toMatch(/\.trade-ladder[^{]*::(before|after)/);
  });
});
