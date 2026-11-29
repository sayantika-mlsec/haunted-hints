import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 108.6: the input row values are read from the CSS text.
// Hand-worked: box 130px wide, 44px tall = 2.75rem x 16px.
// Label 0.875rem = 14px. Helper 0.75rem = 12px. Radius 0.625rem = 10px. Slider gap 0.5rem = 8px.

const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);

function decls(selector: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const block of blocks) {
    if (block.selector !== selector) continue;
    for (const [property, value] of declarationsOf(block.body)) map.set(property, value);
  }
  return map;
}

describe("Trade Check input rows CSS (Requirement 108)", () => {
  it("puts the label at the left, 0.875rem in the control text token", () => {
    const label = decls(".trade-field label");
    expect(label.get("grid-column")).toBe("1");
    expect(label.get("font-size")).toBe("0.875rem");
    expect(label.get("color")).toBe("var(--hh-color-control-text)");
  });

  it("styles the box 130px by 44px with the field background and control border", () => {
    const input = decls(".trade-field input,\n.trade-field select");
    expect(input.get("grid-column")).toBe("2");
    expect(input.get("width")).toBe("130px");
    expect(input.get("height")).toBe("44px");
    expect(input.get("background")).toBe("var(--hh-color-field)");
    expect(input.get("border")).toBe("var(--hh-border-thin) solid var(--hh-color-control-border)");
    expect(input.get("border-radius")).toBe("0.625rem");
    expect(input.get("font-weight")).toBe("600");
    expect(input.get("font-size")).toBe("1rem");
    expect(input.get("text-align")).toBe("right");
    expect(input.get("font-variant-numeric")).toBe("tabular-nums");
  });

  it("sets the helper line to 0.75rem in the faint token", () => {
    const hint = decls(".trade-field-hint");
    expect(hint.get("font-size")).toBe("0.75rem");
    expect(hint.get("color")).toBe("var(--hh-color-faint)");
  });

  it("shows the slider row with label and value at the ends, the orange slider below, gap 0.5rem", () => {
    expect(decls(".trade-slider").get("row-gap")).toBe("0.5rem");
    const range = decls('.trade-slider input[type="range"]');
    expect(range.get("grid-row")).toBe("2");
    expect(range.get("grid-column")).toBe("1 / -1");
    expect(range.get("accent-color")).toBe("var(--hh-color-primary)");
    const value = decls(".trade-slider-value");
    expect(value.get("grid-row")).toBe("1");
    expect(value.get("justify-self")).toBe("end");
  });

  it("wraps at 360px with a shrinking label column and no new media query", () => {
    expect(decls(".trade-field").get("grid-template-columns")).toBe("minmax(0, 1fr) 130px");
    expect(decls(".trade-field label").get("min-width")).toBe("0");
  });
});
