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
    ".trade-ladder-result",
    ".trade-ladder-result > .trade-currency",
    ".trade-ladder-result > .trade-number",
  ]
    .map((s) => rule(s))
    .join("\n") + block("@container (max-width: 40rem)");

describe("price ladder aligned columns", () => {
  // Hand-worked: a rung "Target / ₹ / 135000.00" and its result "Profit after costs / ₹ / 18.40" share three tracks
  // at every width: 1 name (takes the free width), 2 currency symbol, 3 number (both max-content). Each rung is a
  // subgrid over the three. On row 2 of the rung the result is a subgrid too, spanning 1 / -1, so "Profit after costs"
  // starts in track 1 under "Target", its "₹" lands in track 2 and "18.40" in track 3, right-aligned under "135000.00".
  // The tracks grow to the widest value (up to 10000000.00). There is no width-dependent layout change.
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
    // Hand-worked: three tracks (name, symbol, number) at every width, so the old four-track value is replaced.
    expect(list).toMatch(/--hh-ladder-columns:\s*minmax\(0,\s*1fr\) max-content max-content\s*;/);
    // The container query no longer changes the tracks or moves the result.
    const narrow = block("@container (max-width: 40rem)");
    expect(rule(".trade-ladder-list", narrow)).not.toMatch(/--hh-ladder-columns/);
    expect(rule(".trade-ladder-result", narrow)).toBe("");
  });

  it("uses no fixed track widths", () => {
    const list = rule(".trade-ladder-list");
    expect(list).toMatch(/--hh-ladder-columns:/);
    expect(list).toMatch(/display:\s*grid/);
    expect(list).toMatch(/grid-template-columns:\s*var\(--hh-ladder-columns\)/);
    // Hand-worked: one track template (the list's), where there were two (list + narrow block).
    const tracks = [...(list + block("@container (max-width: 40rem)")).matchAll(/--hh-ladder-columns:([^;]*);/g)];
    expect(tracks.length).toBe(1);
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
    // Hand-worked: the result spans all three tracks (1 / -1) on row 2 and re-uses them by subgrid; it was track 4.
    const result = rule(".trade-ladder-result");
    expect(result).toMatch(/grid-column:\s*1 \/ -1/);
    expect(result).toMatch(/grid-row:\s*2\b/);
    expect(result).toMatch(/grid-template-columns:\s*subgrid/);
    expect(rule(".trade-ladder-result > .trade-currency")).toMatch(/grid-column:\s*2\b/);
    expect(rule(".trade-ladder-result > .trade-number")).toMatch(/grid-column:\s*3\b/);
  });

  it("right-aligns the price and result cells with tabular digits", () => {
    // Hand-worked: the result's number cell (track 3) carries the right-align and tabular digits, not the result row.
    for (const selector of [".trade-ladder-rung > .trade-number", ".trade-ladder-result > .trade-number"]) {
      const body = rule(selector);
      expect(body).toMatch(/text-align:\s*right/);
      expect(body).toMatch(/font-variant-numeric:\s*tabular-nums/);
    }
  });

  it("keeps each value on one line", () => {
    const body = rule(".trade-ladder-rung .trade-currency,\n.trade-ladder-rung .trade-number");
    expect(body).toMatch(/white-space:\s*nowrap/);
  });

  // Hand-worked at 360px and at 1200px alike: the result is on row 2 of the rung, start-aligned in track 1 under
  // "Target" (no margin, no padding, no justify-self, no text-align on the row), and the container query holds no rule.
  it("places the result under the price at every width", () => {
    const result = rule(".trade-ladder-result");
    expect(result).toMatch(/grid-column:\s*1 \/ -1/);
    expect(result).toMatch(/grid-row:\s*2\b/);
    expect(block("@container (max-width: 40rem)")).toBe("");
  });

  // Hand-worked: the result row starts at the left edge of track 1 with no offset, like "Target". Only its number
  // cell is right-aligned, so "18.40" ends where "135000.00" ends.
  it("starts the result in track 1 at every width, with its number right-aligned", () => {
    const result = rule(".trade-ladder-result");
    expect(result).toMatch(/margin:\s*0\s*;/);
    expect(result).toMatch(/padding:\s*0\s*;/);
    expect(result).not.toMatch(/text-align|justify-self/);
    expect(rule(".trade-ladder-result > .trade-number")).toMatch(/text-align:\s*right/);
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
