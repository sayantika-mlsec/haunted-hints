import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 114.6: the Simulate input panel values are read from the CSS text, because jsdom has no layout.
// Hand-worked: 0.8125rem x 16px = 13px note. 0.625rem = 10px radius. Padding 0.625rem 0.75rem = 10px 12px.
// Button at least 48px tall (3rem x 16px). 0.75rem = 12px radius. 1rem = 16px text.
const blocks = cssBlocks(readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url));

function decls(selector: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const block of blocks) {
    if (block.media !== null || block.selector.replace(/\s+/g, " ") !== selector) continue;
    for (const [property, value] of declarationsOf(block.body)) map.set(property, value);
  }
  return map;
}

describe("Simulate input panel CSS (Requirement 114)", () => {
  it("sets the Stage note to 0.8125rem in the muted token, and leaves the runs note plain (114.1, 114.4)", () => {
    const note = decls(".trade-sim-stage > .trade-sim-note");
    expect(note.get("font-size")).toBe("0.8125rem");
    expect(note.get("color")).toBe("var(--hh-color-muted-text)");
    expect(decls(".trade-sim-note").has("font-size")).toBe(false);
  });

  it("shows Win size and Loss size as field boxes with tabular digits (114.3)", () => {
    const box = decls(".trade-sim-win-size, .trade-sim-loss-size");
    expect(box.get("background")).toBe("var(--hh-color-field)");
    expect(box.get("border-radius")).toBe("0.625rem");
    expect(box.get("padding")).toBe("0.625rem 0.75rem");
    expect(box.get("font-weight")).toBe("600");
    expect(box.get("font-variant-numeric")).toBe("tabular-nums");
  });

  it("colours the win correct and the loss with the wrong text token (114.3)", () => {
    expect(decls(".trade-sim-win-size").get("color")).toBe("var(--hh-color-correct)");
    expect(decls(".trade-sim-loss-size").get("color")).toBe("var(--hh-color-wrong-text)");
  });

  it("styles Run again 48px tall, radius 0.75rem, orange fill, button text token, 600, 1rem, at the bottom (114.5)", () => {
    const button = decls(".trade-sim-stage button");
    // Task 10.58 (Requirement 126): the button grows to hold a label of two lines, so 48px is a minimum, not a fixed height.
    expect(button.get("min-height")).toBe("48px");
    expect(button.has("height")).toBe(false);
    expect(button.get("border-radius")).toBe("0.75rem");
    expect(button.get("background")).toBe("var(--hh-color-primary)");
    expect(button.get("color")).toBe("var(--hh-color-button-text)");
    expect(button.get("font-weight")).toBe("600");
    expect(button.get("font-size")).toBe("1rem");
    expect(button.get("margin-top")).toBe("auto");
  });
});
