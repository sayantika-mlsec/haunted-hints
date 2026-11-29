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

// Changed in task 11.17: the "lone last tombstone" tests (container rules at 30rem and 48rem that centred a lone last
// stone in a grid) are removed, because the grid and those rules are gone. The stones are a centred wrapping flex row
// now, so the last stone of a row is centred with its row. The new checks are in ui-warning-stones-css.test.ts.
describe("Trade verdict card: no first-child card rules (Requirement 141.4)", () => {
  it("has no first-child or not() rule left for the stone list", () => {
    expect(css).not.toMatch(/\.trade-tombstones[^{]*:(first-child|not\()/);
  });
});

describe("Trade verdict card: values (Requirement 110.1, 110.3, 110.6)", () => {
  // Group 11 (task 11.6): the card is its own element, no longer the first list item.
  const card = ".trade-verdict-card";

  it("the card is a full-width card with a gradient, without span, order or min-height", () => {
    const d = decls(card);
    expect(d.get("grid-column")).toBe("1 / -1");
    expect(d.get("width")).toBe("auto");
    expect(d.get("justify-self")).toBe("stretch");
    expect(d.get("border-radius")).toBe("1.25rem");
    expect(d.get("padding")).toBe("1.5rem");
    // Before: "1px solid #6b3a14". The thin-border token is 1px (Requirement 136.2, task 11.6).
    expect(d.get("border")).toBe("var(--hh-border-thin) solid #6b3a14");
    expect(d.get("gap")).toBe("1.25rem");
    // Before: "#2b1a10" flat. Requirement 136.2 sets the gradient.
    expect(d.get("background")).toBe("linear-gradient(135deg, #2b1a10, #1c1530)");
    expect(d.get("text-align")).toBe("start");
    expect(d.has("min-height")).toBe(false);
    expect(d.has("order")).toBe(false);
  });

  it("the arch ground line is switched off on the card only", () => {
    expect(decls(card + "::after").get("display")).toBe("none");
    expect(decls(".trade-tombstone::after").has("display")).toBe(false);
  });

  it("the explanation is the card headline in the heading face", () => {
    // Before: these values were read on the card itself, 1.375rem, and the colour #d8cde6.
    // Now the headline is its own element at 1.625rem (Requirement 136.5), and #d8cde6 is on the body line (136.6).
    const d = decls(".trade-verdict-headline");
    expect(d.get("font-family")).toBe("var(--hh-font-family-heading)");
    expect(d.get("font-size")).toBe("1.625rem");
    expect(d.get("font-weight")).toBe("600");
    expect(d.get("line-height")).toBe("1.25");
    expect(decls(".trade-verdict-body").get("color")).toBe("#d8cde6");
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
