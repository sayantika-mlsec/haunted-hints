// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);

function decls(selector: string): Map<string, string> {
  const block = blocks.find((b) => b.selector === selector);
  expect(block, selector).toBeDefined();
  return new Map(declarationsOf(block!.body));
}

interface Rule {
  selector: string;
  decls: Map<string, string>;
}

// The rules inside an @container block, in source order. A comma list is split into one rule per selector.
function containerRules(minWidth: string): Rule[] {
  const block = blocks.find((b) => b.selector === "@container (min-width: " + minWidth + ")");
  expect(block, minWidth).toBeDefined();
  const out: Rule[] = [];
  for (const inner of cssBlocks(block!.body)) {
    for (const selector of inner.selector.split(",")) {
      out.push({ selector: selector.trim(), decls: new Map(declarationsOf(inner.body)) });
    }
  }
  return out;
}

const twoColumnRules = containerRules("30rem");
const threeColumnRules = [...twoColumnRules, ...containerRules("48rem")];

function buildList(n: number): HTMLElement[] {
  document.body.innerHTML =
    '<ul class="trade-tombstones">' +
    Array.from({ length: n }, () => '<li class="trade-tombstone"></li>').join("") +
    "</ul>";
  return Array.from(document.querySelectorAll<HTMLElement>("ul.trade-tombstones > li"));
}

// Applies the rules that match one item, in source order. The rules added for the card sit after the old ones
// and out-rank them, so source order gives the same result as the cascade for these selectors.
function centredWidth(rules: Rule[], item: HTMLElement): string | null {
  let justify = "stretch";
  let width = "auto";
  for (const rule of rules) {
    if (!item.matches(rule.selector)) continue;
    justify = rule.decls.get("justify-self") ?? justify;
    width = rule.decls.get("width") ?? width;
  }
  return justify === "center" ? width : null;
}

function centredIndexes(rules: Rule[], n: number): number[] {
  const items = buildList(n);
  return items.flatMap((item, i) => (centredWidth(rules, item) === null ? [] : [i + 1]));
}

const ONE_OF_TWO = "calc((100% - var(--trade-stone-gap)) / 2)";
const ONE_OF_THREE = "calc((100% - 2 * var(--trade-stone-gap)) / 3)";

// Requirement 110.5. Hand-worked example (Card row 600px, gap 16px):
//   two columns: (600 - 16) / 2 = 292px. Card plus one stone leaves that stone alone,
//   292px wide, left edge (600 - 292) / 2 = 154px.
//   three columns: (600 - 32) / 3 = 189.33px. Card plus one stone leaves it alone,
//   left edge (600 - 189.33) / 2 = 205.33px.
// N counts the card. The other N - 1 stones fill the columns, so the last stone is alone when
// (N - 1) mod columns = 1: two columns when N is even, three columns when N = 3k + 2.
describe("Trade verdict card: lone last tombstone (Requirement 110.5, 110.7)", () => {
  it("the width formulas give 292px and 189.33px on a 600px row with a 16px gap", () => {
    expect((600 - 16) / 2).toBe(292);
    expect((600 - 292) / 2).toBe(154);
    expect((600 - 2 * 16) / 3).toBeCloseTo(189.33, 2);
    expect((600 - (600 - 2 * 16) / 3) / 2).toBeCloseTo(205.33, 2);
  });

  it("two columns: the centred stone is the last one when N is even, and the card is never centred", () => {
    // N = 1 card only, 2 centred, 3 none, 4 centred, 5 none, 6 centred, 7 none.
    const expected: Record<number, number[]> = { 1: [], 2: [2], 3: [], 4: [4], 5: [], 6: [6], 7: [] };
    for (let n = 1; n <= 7; n += 1) {
      expect(centredIndexes(twoColumnRules, n), "N = " + n).toEqual(expected[n]);
    }
  });

  it("three columns: the centred stone is the last one when N = 3k + 2", () => {
    // N = 1 card only, 2 centred, 3 none, 4 none, 5 centred, 6 none, 7 none.
    const expected: Record<number, number[]> = { 1: [], 2: [2], 3: [], 4: [], 5: [5], 6: [], 7: [] };
    for (let n = 1; n <= 7; n += 1) {
      expect(centredIndexes(threeColumnRules, n), "N = " + n).toEqual(expected[n]);
    }
  });

  it("the centred stone is one column wide in two columns and one third wide in three", () => {
    const two = buildList(4);
    expect(centredWidth(twoColumnRules, two[3])).toBe(ONE_OF_TWO);
    const three = buildList(5);
    expect(centredWidth(threeColumnRules, three[4])).toBe(ONE_OF_THREE);
  });

  it("the old rules are kept and the new ones come after them in the same blocks", () => {
    expect(twoColumnRules.map((r) => r.selector)).toContain(
      ".trade-tombstones > .trade-tombstone:last-child:nth-child(odd)",
    );
    expect(containerRules("48rem").map((r) => r.selector)).toContain(
      ".trade-tombstones > .trade-tombstone:last-child:nth-child(3n + 1)",
    );
    const own = containerRules("30rem").map((r) => r.selector);
    expect(own.findIndex((s) => s.includes(":not(:first-child)"))).toBeGreaterThan(
      own.indexOf(".trade-tombstones > .trade-tombstone:last-child:nth-child(odd)"),
    );
  });
});

describe("Trade verdict card: values (Requirement 110.1, 110.3, 110.6)", () => {
  const card = ".trade-tombstones > .trade-tombstone:first-child";

  it("the first tombstone is a full-width flat card without span, order or min-height", () => {
    const d = decls(card);
    expect(d.get("grid-column")).toBe("1 / -1");
    expect(d.get("width")).toBe("auto");
    expect(d.get("justify-self")).toBe("stretch");
    expect(d.get("border-radius")).toBe("1.25rem");
    expect(d.get("padding")).toBe("1.5rem");
    expect(d.get("border")).toBe("1px solid #6b3a14");
    expect(d.get("gap")).toBe("1.25rem");
    expect(d.get("background")).toBe("#2b1a10");
    expect(d.get("text-align")).toBe("start");
    expect(d.has("min-height")).toBe(false);
    expect(d.has("order")).toBe(false);
    expect(d.get("background")).not.toMatch(/gradient/);
  });

  it("the arch ground line is switched off on the card only", () => {
    expect(decls(card + "::after").get("display")).toBe("none");
    expect(decls(".trade-tombstone::after").has("display")).toBe(false);
  });

  it("the explanation is the card headline in the heading face", () => {
    const d = decls(card);
    expect(d.get("font-family")).toBe("var(--hh-font-family-heading)");
    expect(d.get("font-size")).toBe("1.375rem");
    expect(d.get("font-weight")).toBe("600");
    expect(d.get("line-height")).toBe("1.25");
    expect(d.get("color")).toBe("#d8cde6");
  });

  it("the name and the main marker are 0.9375rem with line height 1.5", () => {
    const d = decls(card + " .trade-tombstone-name,\n" + card + " .trade-tombstone-main");
    expect(d.get("font-size")).toBe("0.9375rem");
    expect(d.get("line-height")).toBe("1.5");
  });

  it("the verdict line is 0.8125rem, uppercase, 0.4px letter spacing, warm token", () => {
    const d = decls(".trade-verdict");
    expect(d.get("font-size")).toBe("0.8125rem");
    expect(d.get("text-transform")).toBe("uppercase");
    expect(d.get("letter-spacing")).toBe("0.4px");
    expect(d.get("color")).toBe("var(--hh-color-warm)");
  });

  it("adds no sentence: the stylesheet has no content string except the dagger and shape marks (110.4, 110.7)", () => {
    const withoutCard = css.slice(css.indexOf("/* Verdict card (Requirement 110)"), css.indexOf("/* The name and the main marker"));
    expect(withoutCard).not.toMatch(/content\s*:/);
  });
});
