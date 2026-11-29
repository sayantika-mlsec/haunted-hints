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
  // Changed in task 11.17: the list is a centred wrapping flex row (was a grid with one column as the base).
  it("lays the list out as a centred wrapping flex row", () => {
    const list = rule(".trade-tombstones");
    expect(list).toMatch(/display\s*:\s*flex/);
    expect(list).toMatch(/flex-wrap\s*:\s*wrap/);
    expect(list).toMatch(/justify-content\s*:\s*center/);
    expect(list).not.toMatch(/grid-template-columns/);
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

  // Changed in task 11.17: the two and three column container queries and the lone last stone rules are gone.
  // The stones wrap in a flex row, and each stone is at most half the row less half the gap, so two always fit.
  it("keeps only the narrow inset container query and has no lone last stone rule", () => {
    const blocks = containerBlocks().filter((b) => b.includes(".trade-tombstones"));
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatch(/@container\s*\(width < 30rem\)/);
    expect(css).not.toMatch(/:last-child:nth-child\((odd|3n \+ 1)\)/);
    expect(css).not.toMatch(/repeat\(\s*[23]\s*,/);
    expect(css).not.toMatch(/grid-column\s*:[^;]*span/);
    expect(rule(".trade-tombstones > .trade-tombstone")).toMatch(/max-width\s*:\s*calc\(\(100%\s*-\s*var\(--trade-stone-gap\)\)\s*\/\s*2\)/);
  });

  it("uses no order rule and no -reverse direction in the grid rules", () => {
    expect(css).not.toMatch(/(^|[;{\s])order\s*:/);
    expect(css).not.toMatch(/-reverse/);
  });
});
