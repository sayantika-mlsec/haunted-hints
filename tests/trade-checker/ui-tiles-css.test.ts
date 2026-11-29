import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 111.6: the tile values, read from the CSS text.
// Hand-worked sizes at the 16px root: 10.625rem x 16 = 170px, 0.75rem x 16 = 12px,
// 1rem x 16 = 16px, 0.8125rem x 16 = 13px, 1.875rem x 16 = 30px.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);

/** Merged declarations of every non-media block whose selector list contains `selector`. */
function declared(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const block of cssBlocks(css)) {
    if (block.media !== null) continue;
    if (!block.selector.split(",").map((s) => s.trim()).includes(selector)) continue;
    for (const [prop, value] of declarationsOf(block.body)) out.set(prop, value);
  }
  return out;
}

describe("Trade Check tiles (Requirement 111)", () => {
  it("grid: as many columns as fit, minimum 10.625rem (170px), gap 0.75rem (12px)", () => {
    const grid = declared(".trade-tiles");
    expect(grid.get("display")).toBe("grid");
    expect(grid.get("grid-template-columns")).toBe("repeat(auto-fit, minmax(10.625rem, 1fr))");
    expect(grid.get("gap")).toBe("0.75rem");
  });

  it("tile: panel token, 1px panel border, radius 1rem (16px), padding 1rem (16px)", () => {
    const tile = declared(".trade-tile");
    expect(tile.get("background")).toBe("var(--hh-color-surface)");
    expect(tile.get("border")).toBe("var(--hh-border-thin) solid var(--hh-color-panel-border)");
    expect(tile.get("border-radius")).toBe("var(--hh-radius-tile)");
    expect(tile.get("padding")).toBe("1rem");
  });

  it("label: 0.8125rem (13px) in the muted token", () => {
    const label = declared(".trade-tile-title");
    expect(label.get("font-size")).toBe("0.8125rem");
    expect(label.get("color")).toBe("var(--hh-color-muted-text)");
  });

  it("figure: heading face, 1.875rem (30px), weight 600, tabular digits, one line", () => {
    const figure = declared(".trade-tile-value");
    expect(figure.get("font-family")).toBe("var(--hh-font-family-heading)");
    expect(figure.get("font-size")).toBe("1.875rem");
    expect(figure.get("font-weight")).toBe("600");
    expect(figure.get("font-variant-numeric")).toBe("tabular-nums");
    expect(figure.get("white-space")).toBe("nowrap");
  });

  it("note: 0.8125rem (13px) in the faint token, may wrap", () => {
    const note = declared(".trade-tile-note");
    expect(note.get("font-size")).toBe("0.8125rem");
    expect(note.get("color")).toBe("var(--hh-color-faint)");
    expect(note.has("white-space")).toBe(false);
  });
});
