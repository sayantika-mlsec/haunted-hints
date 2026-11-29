// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 137 (task 11.7): tiles and page rhythm, read from the CSS text and the DOM order.
// Hand-worked sizes at the 16px root:
//   Card gap: mockup `gap:20px` on the verdict column = 20 / 16 = 1.25rem.
//   Tile grid (row 32): mockup minmax(170px,1fr), gap 12px -> 170 / 16 = 10.625rem, 12 / 16 = 0.75rem.
//   Tile box (row 33): mockup radius 16px, padding 16px -> 1rem each (radius is the token --hh-radius-tile).
//   Tile text (row 34): label 13px = 0.8125rem; figure 30px = 1.875rem, weight 600; note 13px = 0.8125rem.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);

afterEach(cleanup);

function declared(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const block of cssBlocks(css)) {
    if (block.media !== null) continue;
    if (!block.selector.split(",").map((s) => s.trim()).includes(selector)) continue;
    for (const [prop, value] of declarationsOf(block.body)) out.set(prop, value);
  }
  return out;
}

describe("Trade Check page rhythm (Requirement 137)", () => {
  it("the Card column is a flex column with a 1.25rem gap (137.3)", () => {
    expect(declared(".hh-shell__card").get("gap")).toBe("1.25rem");
  });

  it("the tile grid, box and text keep the values of rows 32 to 34 (137.1)", () => {
    const grid = declared(".trade-tiles");
    expect(grid.get("grid-template-columns")).toBe("repeat(auto-fit, minmax(10.625rem, 1fr))");
    expect(grid.get("gap")).toBe("0.75rem");
    const tile = declared(".trade-tile");
    expect(tile.get("border-radius")).toBe("var(--hh-radius-tile)");
    expect(tile.get("padding")).toBe("1rem");
    expect(declared(".trade-tile-title").get("font-size")).toBe("0.8125rem");
    const figure = declared(".trade-tile-value");
    expect(figure.get("font-size")).toBe("1.875rem");
    expect(figure.get("font-weight")).toBe("600");
    expect(figure.get("white-space")).toBe("nowrap");
    expect(declared(".trade-tile-note").get("font-size")).toBe("0.8125rem");
  });

  it("the Card gap is not doubled by a top margin on the checks panel", () => {
    expect(declared(".trade-ladder-checks").has("margin-top")).toBe(false);
  });

  it("uses no order and no reverse direction", () => {
    expect(css).not.toMatch(/(^|[;{\s])order\s*:/);
    expect(css).not.toMatch(/-reverse/);
  });

  it("the Card holds the verdict card, then the tiles, then the checks panel, then the other stones (137.1)", () => {
    render(createElement(TradeApp, { applyTitle: vi.fn() }));
    const card = document.querySelector(".hh-shell__card");
    if (card === null) throw new Error("no card");
    const at = (selector: string): number => {
      const found = card.querySelector(selector);
      if (found === null) throw new Error("missing " + selector);
      let node: Element = found;
      while (node.parentElement !== card) node = node.parentElement as Element;
      return Array.from(card.children).indexOf(node);
    };
    const order = [
      at(".trade-verdict-card"),
      at(".trade-tiles"),
      // Changed in task 11.10 (Requirement 139.1): the wrapper is div.trade-chart-row.
      at(".trade-chart-row"),
      // Changed in task 11.11 (Requirement 141.1, 141.9): the other stones sit in section.trade-stone-area.
      at(".trade-stone-area"),
    ];
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size).toBe(4);
  });
});
