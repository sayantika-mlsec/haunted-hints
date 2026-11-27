import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("apps/trade-checker/ui/trade-checker.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

const rule = (selector: string): string => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";
};

const containerBlocks = (): string[] => {
  const blocks: string[] = [];
  const re = /@container[^{]*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(css)) !== null) {
    let depth = 1;
    let i = re.lastIndex;
    while (i < css.length && depth > 0) {
      if (css[i] === "{") depth += 1;
      if (css[i] === "}") depth -= 1;
      i += 1;
    }
    blocks.push(css.slice(m.index, i));
  }
  return blocks;
};

describe("tombstone grid", () => {
  it("lays the list out as a grid with one column as the base", () => {
    const list = rule(".trade-tombstones");
    expect(list).toMatch(/display\s*:\s*grid/);
    expect(list).toMatch(/grid-template-columns\s*:\s*1fr\s*;/);
  });

  it("keeps no fixed flex or 13rem width on .trade-tombstone", () => {
    const stone = rule(".trade-tombstone");
    expect(stone).not.toMatch(/flex\s*:\s*0 0 auto/);
    expect(stone).not.toMatch(/13rem/);
    expect(stone).toMatch(/width\s*:\s*auto/);
  });

  it("makes the Card a size container", () => {
    expect(rule(".hh-shell__card")).toMatch(/container-type\s*:\s*inline-size/);
  });

  it("uses container queries for two and three columns and centres a lone last stone at one column width", () => {
    // Hand-worked: a Card row of 600px with a 16px column gap.
    // Two columns: (600 - 16) / 2 = 292px each. The lone stone is (600 - 16) / 2 = 292px wide,
    //   its left edge is (600 - 292) / 2 = 154px.
    // Three columns: (600 - 32) / 3 = 189.33px each. The lone stone is 189.33px wide,
    //   its left edge is (600 - 189.33) / 2 = 205.33px = the middle column's left edge (189.33 + 16).
    // Five stones in two columns: two rows of two, the fifth alone in row three, one column wide and centred.
    // Four stones in three columns: one row of three, the fourth alone in row two, centred in the middle column.
    // Five stones in three columns: two stones on row two, so no stone is alone and no rule applies.
    const blocks = containerBlocks();
    const two = blocks.find((b) => /repeat\(\s*2\s*,/.test(b));
    const three = blocks.find((b) => /repeat\(\s*3\s*,/.test(b));
    expect(blocks.length).toBeGreaterThanOrEqual(2);
    expect(two).toBeDefined();
    expect(three).toBeDefined();
    const twoLone = /:last-child:nth-child\(odd\)\s*\{([^}]*)\}/.exec(two ?? "")?.[1] ?? "";
    expect(twoLone).toMatch(/width\s*:\s*calc\(\(100%\s*-\s*var\(--trade-stone-gap\)\)\s*\/\s*2\)/);
    expect(twoLone).toMatch(/justify-self\s*:\s*center/);
    const threeLone = /:last-child:nth-child\(3n \+ 1\)\s*\{([^}]*)\}/.exec(three ?? "")?.[1] ?? "";
    expect(threeLone).toMatch(/width\s*:\s*calc\(\(100%\s*-\s*2\s*\*\s*var\(--trade-stone-gap\)\)\s*\/\s*3\)/);
    expect(threeLone).toMatch(/justify-self\s*:\s*center/);
    expect(css).not.toMatch(/grid-column\s*:[^;]*span/);
  });

  it("uses no order rule and no -reverse direction in the grid rules", () => {
    expect(css).not.toMatch(/(^|[;{\s])order\s*:/);
    expect(css).not.toMatch(/-reverse/);
  });
});
