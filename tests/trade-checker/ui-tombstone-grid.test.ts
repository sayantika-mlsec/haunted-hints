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

  it("uses container queries for two and three columns and spans the odd last stone", () => {
    // Five stones in two columns: rows 1 and 2 hold stones 1-4 (two each),
    // the fifth is the odd last child, so it spans both columns in a third row.
    const blocks = containerBlocks();
    const two = blocks.find((b) => /repeat\(\s*2\s*,/.test(b));
    const three = blocks.find((b) => /repeat\(\s*3\s*,/.test(b));
    expect(blocks.length).toBeGreaterThanOrEqual(2);
    expect(two).toBeDefined();
    expect(three).toBeDefined();
    expect(two).toMatch(/:last-child:nth-child\(odd\)\s*\{[^}]*grid-column\s*:\s*1\s*\/\s*-1/);
  });

  it("uses no order rule and no -reverse direction in the grid rules", () => {
    expect(css).not.toMatch(/(^|[;{\s])order\s*:/);
    expect(css).not.toMatch(/-reverse/);
  });
});
