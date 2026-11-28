import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";
// Repair under task 10.8: the Card is the only panel, and an empty Stage draws no panel.
// Read from the CSS text. Hand-worked: padding 0 and border 0 leave no box, so 1.5rem (Card padding) is the only inset.
const shell = cssBlocks(readTextFile("../skeleton/shell.css", import.meta.url));
const trade = cssBlocks(readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url));

function declarations(blocks: ReturnType<typeof cssBlocks>, selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.media === null && x.selector.split(",").map((s) => s.trim()).includes(selector))) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("repair 1: no box inside the Card", () => {
  test.each([".hh-shell__card .hh-screen", ".hh-shell__card .hh-practise"])("%s has no border, padding or background", (selector) => {
    const d = declarations(shell, selector);
    expect(d.get("border")).toBe("0");
    expect(d.get("padding")).toBe("0");
    expect(d.get("background")).toBe("none");
  });

  test("inner parts keep their own borders", () => {
    const physics = cssBlocks(readTextFile("../apps/physics/src/physics.css", import.meta.url));
    expect(declarations(physics, ".hh-physics-prediction").get("border")).toBeDefined();
    expect(declarations(physics, ".hh-physics-observe__region").get("border")).toBeDefined();
    expect(declarations(physics, ".hh-physics-explore .hh-screen__text:nth-of-type(-n + 2)").get("border-left")).toBeDefined();
  });
});

describe("repair 2: an empty Stage draws no panel", () => {
  test("a Stage with only hidden children is display: none", () => {
    const d = declarations(trade, ".hh-shell__stage:not(:has(> :not(.trade-tab-off)))");
    expect(d.get("display")).toBe("none");
  });
});
