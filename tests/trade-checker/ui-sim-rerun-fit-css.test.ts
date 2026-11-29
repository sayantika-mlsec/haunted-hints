import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 126: the Run again button grows to hold its label. The CSS text is read, because jsdom has no layout.
// Hand-worked: one line = line-height + 2 x padding-block + 2 x border.
// Text 1rem = 16px, normal line height about 19px, padding-block 0.5rem = 8px, border 0.
// One line: 19 + 2 x 8 + 0 = 35px, which is below the 48px minimum, so the button is 48px, as before.
// Two Bengali lines: 2 x 19 + 2 x 8 + 0 = 54px, which is above 48px, so the button grows to 54px
// and the text keeps 8px above and 8px below.
const blocks = cssBlocks(readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url));

function decls(selector: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const block of blocks) {
    if (block.media !== null || block.selector.replace(/\s+/g, " ") !== selector) continue;
    for (const [property, value] of declarationsOf(block.body)) map.set(property, value);
  }
  return map;
}

describe("Run again button fits its text (Requirement 126)", () => {
  const button = decls(".trade-sim-stage button");

  it("has a 48px minimum height and no fixed height (126.1, 126.4, 126.6)", () => {
    expect(button.get("min-height")).toBe("48px");
    expect(button.has("height")).toBe(false);
  });

  it("has symmetric block padding with no separate top or bottom padding (126.2, 126.6)", () => {
    expect(button.get("padding-block")).toBe("var(--hh-space-unit)");
    expect(button.has("padding-top")).toBe(false);
    expect(button.has("padding-bottom")).toBe(false);
  });

  it("keeps border-box sizing and uses no order (126.5)", () => {
    expect(button.get("box-sizing")).toBe("border-box");
    expect(button.has("order")).toBe(false);
  });
});
