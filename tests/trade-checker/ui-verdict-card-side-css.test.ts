import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 131: from 40rem the tombstone drawing of the first Check card sits left of the headline, the warning name
// and the main marker. The CSS text is read, because jsdom has no layout. The look is a hand check at 400px and 1440px,
// in English and in Bengali.
//
// Width arithmetic (16px per rem). The Trade shell: side margin 32px (2rem), shell = min(1376, width - 2 x 32).
//   Stage basis 23.75rem = 380px, Card basis 38.75rem = 620px, gap 1.5rem = 24px, the Card grows twice as fast as the Stage.
// At 1440px, English and Bengali alike:
//   shell = min(1376, 1440 - 64) = 1376px. Free space = 1376 - (380 + 24 + 620) = 352px, shared 1 : 2.
//   Card = 620 + 352 x 2 / 3 = 854.67px. Card content = 854.67 - 2 (border 1px) - 48 (padding 1.5rem) = 804.67px.
//   The first card's inner width = 804.67 - 2 (border 1px) - 48 (padding 1.5rem) = 754.67px.
//   Column 1 = 4rem = 64px (the mark), column gap 1.25rem = 20px, so the text column = 754.67 - 64 - 20 = 670.67px.
// At 640px (the 40rem threshold):
//   shell = 640 - 2 x 16 = 608px (side margin 1rem). 380 + 24 + 620 = 1024 does not fit, so the Card is alone on its line, 608px.
//   Card content = 608 - 2 - 48 = 558px. Inner width = 558 - 2 - 48 = 508px. Text column = 508 - 64 - 20 = 424px.
// At 400px the block does not apply (400px is below 640px): the card stays stacked, 400 - 32 - 2 - 48 - 2 - 48 = 268px wide.
// Bengali text only wraps to more lines inside the text column (minmax(0, 1fr)); the widths above do not change.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);

// Group 11 (task 11.6): the card is its own element, no longer the first list item.
const CARD = ".trade-verdict-card";
const MARK = CARD + " > .trade-tombstone-mark";
const TEXT = CARD + " > .trade-verdict-text";
const SIDE = "(min-width: 40rem)";

function rule(selector: string, media: string | null): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.selector === selector && x.media === media)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("Check tombstone beside the headline (Requirement 131)", () => {
  it("the width arithmetic holds", () => {
    const card1440 = 620 + (352 * 2) / 3;
    expect(card1440).toBeCloseTo(854.67, 2);
    const inner1440 = card1440 - 2 - 48 - 2 - 48;
    expect(inner1440).toBeCloseTo(754.67, 2);
    expect(inner1440 - 64 - 20).toBeCloseTo(670.67, 2);
    const inner640 = 640 - 32 - 2 - 48 - 2 - 48;
    expect(inner640).toBe(508);
    expect(inner640 - 64 - 20).toBe(424);
    expect(400 - 32 - 2 - 48 - 2 - 48).toBe(268);
    expect(40 * 16).toBe(640);
  });

  it("the card sets two columns and a column gap from 40rem", () => {
    const d = rule(CARD, SIDE);
    expect(d.get("grid-template-columns")).toBe("auto minmax(0, 1fr)");
    expect(d.get("column-gap")).toBe("1.25rem");
    expect([...d.keys()].sort()).toEqual(["column-gap", "grid-template-columns"]);
  });

  it("the mark sits in column 1 and spans three rows from 40rem", () => {
    const d = rule(MARK, SIDE);
    expect(d.get("grid-column")).toBe("1");
    expect(d.get("grid-row")).toBe("1 / span 3");
    // Before: "start". Requirement 136.2 centres the items on the cross axis.
    expect(d.get("align-self")).toBe("center");
    expect([...d.keys()].sort()).toEqual(["align-self", "grid-column", "grid-row"]);
  });

  it("the text column spans the same three rows from 40rem, so the card is not taller than its text", () => {
    const d = rule(TEXT, SIDE);
    expect(d.get("grid-row")).toBe("1 / span 3");
    expect([...d.keys()]).toEqual(["grid-row"]);
    expect(rule(TEXT, null).has("grid-row")).toBe(false);
  });

  it("the new rules sit only inside the 40rem block, and the base rules have none of them", () => {
    for (const selector of [CARD, MARK]) {
      const base = rule(selector, null);
      for (const p of ["grid-template-columns", "column-gap", "grid-row", "align-self"]) {
        expect(base.has(p), selector + " " + p).toBe(false);
      }
    }
    expect(rule(MARK, null).has("grid-column")).toBe(false);
    // The tab bar has its own 40rem block, so only the tombstone rules are compared.
    // Before: [CARD, MARK] and two blocks, found by the text "trade-tombstone". The card selectors now name the card.
    const sideBlocks = blocks.filter((b) => b.media === SIDE && b.selector.includes("trade-verdict-card"));
    expect(sideBlocks.map((b) => b.selector).sort()).toEqual([CARD, MARK, TEXT].sort());
    const otherMedia = blocks.filter((b) => b.media !== null && b.selector.includes("trade-verdict-card"));
    expect(otherMedia.length).toBe(3);
  });

  it("the parent rules the result depends on are present", () => {
    // The card is a grid that spans the whole list row, so its width is the Card content (804.67px at 1440px).
    const card = rule(CARD, null);
    expect(card.get("display")).toBe("grid");
    expect(card.get("grid-column")).toBe("1 / -1");
    expect(card.get("gap")).toBe("1.25rem");
    expect(card.get("padding")).toBe("1.5rem");
    expect(card.get("width")).toBe("auto");
    // The mark is a block 4rem (64px) wide, which is column 1 of the template.
    const mark = rule(MARK, null);
    expect(mark.get("display")).toBe("block");
    expect(mark.get("width")).toBe("4rem");
    expect(mark.get("height")).toBe("4.75rem");
    expect(mark.get("position")).toBe("static");
    // Changed in task 11.17: the list is a centred wrapping flex row (was a grid), and the Card is the size container.
    expect(rule(".trade-tombstones", null).get("display")).toBe("flex");
    expect(rule(".hh-shell__card", null).get("container-type")).toBe("inline-size");
    // The Card box counts padding and border inside its width.
    expect(rule(".trade-tombstone", null).get("box-sizing")).toBe("border-box");
  });

  it("the block keeps DOM order: no order property and no -reverse direction", () => {
    const sideText = blocks.filter((b) => b.media === SIDE && b.selector.includes("trade-verdict-card")).map((b) => b.selector + "{" + b.body + "}").join("\n");
    expect(sideText).not.toMatch(/(^|[;{\s])order\s*:/);
    expect(sideText).not.toMatch(/-reverse/);
  });
});
