import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 112.6: the CSS text is read and the values are checked.
// Hand-worked sizes (root font size 16px):
//   padding 1.125rem x 16 = 18px
//   gap 0.625rem x 16 = 10px
//   title 0.8125rem x 16 = 13px
//   row 0.875rem x 16 = 14px
//   Show every charge button min-height 44px (task 10.33, Requirement 109.3)

const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);

function decls(selector: string, media: string | null = null): Map<string, string> {
  const found = blocks.filter((b) => b.selector === selector && b.media === media);
  expect(found.length, selector).toBe(1);
  return new Map(declarationsOf(found[0].body));
}

describe("Trade Check checks panel values (Requirement 112)", () => {
  it("the panel has the panel token, thin border, radius, 1.125rem padding and 0.625rem gap (112.1)", () => {
    const d = decls(".trade-ladder-checks");
    expect(d.get("background")).toBe("var(--hh-color-surface)");
    expect(d.get("border")).toBe("var(--hh-border-thin) solid var(--hh-color-panel-border)");
    expect(d.get("border-radius")).toBe("var(--hh-radius-tile)");
    expect(d.get("padding")).toBe("1.125rem");
    expect(d.get("gap")).toBe("0.625rem");
  });

  it("the title is 0.8125rem in the muted token (112.2)", () => {
    const d = decls(".trade-checks-title");
    expect(d.get("font-size")).toBe("0.8125rem");
    expect(d.get("color")).toBe("var(--hh-color-muted-text)");
  });

  it("each row is 0.875rem and the value column has tabular digits (112.2)", () => {
    expect(decls(".trade-check").get("font-size")).toBe("0.875rem");
    expect(decls(".trade-check > .trade-check-value").get("font-variant-numeric")).toBe("tabular-nums");
  });

  it("the mark colours and the three tracks stay (112.3, 112.5)", () => {
    // Requirement 139.5 and 139 grid: fail uses the primary colour, and the tracks are glyph, name, value.
    expect(decls(".trade-check-mark.trade-check-fail").get("color")).toBe("var(--hh-color-primary)");
    expect(decls(".trade-check-mark.trade-check-pass").get("color")).toBe("var(--hh-color-correct)");
    expect(decls(".trade-checks-list").get("--hh-checks-columns")).toBe("auto minmax(0, 1fr) max-content");
  });

  // Changed in task 11.17: the Show every charge button is gone from the panel. This checks the shared Details button rule.
  it("the Details button is 44px tall (112.4)", () => {
    expect(decls(".trade-details-button").get("min-height")).toBe("44px");
  });
});
