import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 127 (task 10.59): the Run again button sits at the bottom of the left panel when the panels are side by side.
// The CSS text is read, because jsdom has no layout. The 400px and 1440px, English and Bengali look is a hand check.
//
// Cause of the unmet Requirement 114.5: margin-top: auto on the button only moves it when its parent flex column is taller
// than its content. .trade-sim-stage is a flex item of the Stage panel with the default flex 0 1 auto, so it is exactly as
// tall as its content and has no free space. The old 114.5 case only checked that the button rule held margin-top: auto
// and never checked the parent rule. The fix is flex: 1 1 auto on the inner column, and this test checks the parents.
//
// Hand-worked: at 1440px the shell is min(1376, 1440 - 2 x 32) = 1376px. Stage 380 + gap 24 + Card 620 = 1024px,
// so 1376 - 1024 = 352px is free and the panels sit side by side. The body stretches the Stage to the Card height,
// the inner column grows into that height, and the free space inside it pushes the button down. The gap below the
// button is the Stage padding, 1.5rem = 24px.
// At 400px the shell is 400 - 2 x 16 = 368px and 1024 > 368, so the row wraps. The Stage is its own row, its height is
// its content height, there is no free space and the button stays where it is.
const shell = cssBlocks(readTextFile("../../skeleton/shell.css", import.meta.url));
const trade = cssBlocks(readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url));

function decls(blocks: typeof shell, selector: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const block of blocks) {
    if (block.media !== null || block.selector.replace(/\s+/g, " ") !== selector) continue;
    for (const [property, value] of declarationsOf(block.body)) map.set(property, value);
  }
  return map;
}

describe("Run again at the bottom of the left panel (Requirement 127)", () => {
  const body = decls(shell, ".hh-shell__body");
  const stage = decls(shell, ".hh-shell__stage, .hh-shell__card");
  const column = decls(trade, ".trade-sim, .trade-sim-stage");
  const grow = decls(trade, ".hh-shell__stage > .trade-sim-stage");
  const button = decls(trade, ".trade-sim-stage button");

  it("the body is a wrapping row that stretches its panels", () => {
    expect(body.get("display")).toBe("flex");
    expect(body.get("flex-wrap")).toBe("wrap");
    expect(body.get("align-items")).toBe("stretch");
  });

  it("the Stage panel and the inner column are flex columns", () => {
    expect(stage.get("display")).toBe("flex");
    expect(stage.get("flex-direction")).toBe("column");
    expect(column.get("display")).toBe("flex");
    expect(column.get("flex-direction")).toBe("column");
  });

  it("the inner column grows to fill the Stage panel", () => {
    expect(grow.get("flex")?.startsWith("1")).toBe(true);
  });

  it("the button has margin-top: auto and keeps the 48px minimum and block padding", () => {
    expect(button.get("margin-top")).toBe("auto");
    expect(button.get("min-height")).toBe("48px");
    expect(button.has("padding-block")).toBe(true);
    expect(button.has("height")).toBe(false);
  });

  it("none of these rules uses order or a reverse direction", () => {
    for (const map of [body, stage, column, grow, button]) {
      expect(map.has("order")).toBe(false);
      expect(map.get("flex-direction") ?? "").not.toContain("-reverse");
    }
  });
});
