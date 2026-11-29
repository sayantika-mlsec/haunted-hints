import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);

function decls(selector: string): Map<string, string> {
  const block = cssBlocks(css).find((b) => b.selector === selector);
  expect(block, selector).toBeDefined();
  return new Map(declarationsOf(block!.body));
}

// Requirement 109.1, 109.3, 109.5. Hand-worked values at a 16px root:
//   0.8125rem x 16 = 13px chip text, 0.5rem x 16 = 8px gap and vertical padding,
//   0.75rem x 16 = 12px side padding, 0.625rem x 16 = 10px button radius,
//   0.875rem x 16 = 14px button text, min height 44px.
describe("Trade chips and Details buttons (Requirement 109)", () => {
  it("instrument chips are pills in a wrapping row with a 0.5rem gap (109.1)", () => {
    const row = decls(".trade-group .trade-market-group");
    expect(row.get("flex-wrap")).toBe("wrap");
    expect(row.get("gap")).toBe("0.5rem");
    const chip = decls(".trade-group .trade-market-button");
    expect(chip.get("padding")).toBe("0.5rem 0.75rem");
    expect(chip.get("border-radius")).toBe("999px");
    expect(chip.get("font-size")).toBe("0.8125rem");
    expect(chip.get("background")).toBe("var(--hh-color-chip)");
    expect(chip.get("min-height")).toBe("44px");
  });

  it("the Details buttons have the control style (109.3)", () => {
    const b = decls(".trade-details-button");
    expect(b.get("min-height")).toBe("44px");
    expect(b.get("text-align")).toBe("start");
    expect(b.get("border")).toBe("var(--hh-border-thin) solid var(--hh-color-control-border)");
    expect(b.get("background")).toBe("transparent");
    expect(b.get("color")).toBe("var(--hh-color-control-text)");
    expect(b.get("font-weight")).toBe("500");
    expect(b.get("font-size")).toBe("0.875rem");
    expect(b.get("border-radius")).toBe("0.625rem");
    expect(b.get("gap")).toBe("0.5rem");
  });

  it("the Assumptions button keeps the full column width (109.5)", () => {
    const b = decls(".trade-details-button");
    expect(b.get("box-sizing")).toBe("border-box");
    expect(b.get("width")).toBe("100%");
    expect(b.get("max-width")).toBe("100%");
  });
});
