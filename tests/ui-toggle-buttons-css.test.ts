import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Requirement 91: language buttons and market buttons.
// Hand-worked at 16px to the rem:
//   padding 0 1rem        = 0 16px
//   font-size 0.875rem    = 0.875 x 16 = 14px
//   radius 0.625rem       = 0.625 x 16 = 10px
//   gap 0.375rem          = 0.375 x 16 = 6px
//   min-height 44px       = 2.75rem x 16, the tap size.
const shell = cssBlocks(readTextFile("../skeleton/shell.css", import.meta.url));
const trade = cssBlocks(readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url));

function rule(blocks: ReturnType<typeof cssBlocks>, selector: string): Map<string, string> {
  const found = blocks
    .filter((b) => b.selector === selector && b.media === null)
    .flatMap((b) => declarationsOf(b.body));
  return new Map(found);
}

const CASES: Array<[string, ReturnType<typeof cssBlocks>, string, string, string]> = [
  ["language", shell, ".hh-shell .hh-language__button", ".hh-shell .hh-language__button--active", ".hh-shell .hh-language"],
  ["market", trade, ".trade-market-button", ".trade-market-active", ".trade-market-group"],
];

describe("language and market buttons", () => {
  for (const [name, blocks, base, active, group] of CASES) {
    test(`${name}: unselected button values`, () => {
      const d = rule(blocks, base);
      expect(d.get("min-height")).toBe("44px");
      expect(d.get("padding")).toBe("0 1rem");
      expect(d.get("border-radius")).toBe("0.625rem");
      expect(d.get("border")).toBe("var(--hh-border-thin) solid var(--hh-color-control-border)");
      expect(d.get("background")).toBe("transparent");
      expect(d.get("color")).toMatch(/^var\(--hh-color-control-text/);
      expect(d.get("font-weight")).toBe("500");
      expect(d.get("font-size")).toBe("0.875rem");
      expect(d.has("height")).toBe(false);
    });

    test(`${name}: selected button values`, () => {
      const d = rule(blocks, active);
      expect(d.get("border-color")).toBe("var(--hh-color-primary)");
      expect(d.get("background")).toBe("var(--hh-color-selected-tint)");
      expect(d.get("color")).toBe("var(--hh-color-selected-text)");
      expect(d.get("font-weight")).toBe("600");
      expect([...d.keys()]).not.toContain("border-width");
      expect([...d.keys()]).not.toContain("border-style");
    });

    test(`${name}: gap between buttons is 0.375rem`, () => {
      expect(rule(blocks, group).get("gap")).toBe("0.375rem");
    });
  }

  test("shell.css has no order and no reverse direction", () => {
    const text = readTextFile("../skeleton/shell.css", import.meta.url);
    expect(text).not.toMatch(/(^|[\s;{])order\s*:/);
    expect(text).not.toContain("-reverse");
  });
});
