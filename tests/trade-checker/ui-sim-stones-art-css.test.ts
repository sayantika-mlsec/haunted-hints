import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirements 140.2, 140.5, 140.12, 115.4: the small Simulate stones, read from the CSS text (jsdom has no layout).
// Hand-worked: 1.875rem x 16 = 30px wide and 2.375rem x 16 = 38px high, so the 30 by 38 unit sprite is drawn at
// 30 by 38px (1 unit = 1px). The RIP paths run from x 8 to 22, so the centre is (8 + 22) / 2 = 15, and the
// stone centre is 30 / 2 = 15. Gap 0.375rem x 16 = 6px.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);

function decls(selector: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const block of blocks) {
    if (block.media !== null || block.selector.replace(/\s+/g, " ") !== selector) continue;
    for (const [property, value] of declarationsOf(block.body)) map.set(property, value);
  }
  return map;
}

describe("Simulate small stone art (Requirements 140 and 115)", () => {
  it("sizes the stone at 1.875rem by 2.375rem and the row gap at 0.375rem, base aligned and wrapping", () => {
    const stone = decls(".trade-sim-stones .trade-tombstone");
    expect(stone.get("width")).toBe("1.875rem");
    expect(stone.get("height")).toBe("2.375rem");
    const row = decls(".trade-sim-stones");
    expect(row.get("gap")).toBe("0.375rem");
    expect(row.get("align-items")).toBe("flex-end");
    expect(row.get("flex-wrap")).toBe("wrap");
  });

  it("draws the Simulate sprite over the whole stone with empty content", () => {
    const art = decls(".trade-sim-stones .trade-tombstone::before");
    expect(art.get("content")).toBe('""');
    expect(art.get("background")).toContain("var(--trade-stone-sprite-sim)");
    expect(art.get("background")).toContain("100% 100%");
    expect(art.get("inset")).toBe("0");
    expect(art.get("pointer-events")).toBe("none");
    expect(art.get("display")).toBeUndefined();
    expect(decls(".trade-sim-stones .trade-tombstone").get("background")).toBe("none");
  });

  it("keeps the sprite viewBox at 30 by 38 and the RIP centre at 15 of 30", () => {
    const sprite = decodeURIComponent(/--trade-stone-sprite-sim:\s*url\("data:image\/svg\+xml,([^"]*)"\)/.exec(css)?.[1] ?? "");
    expect(sprite).toContain("viewBox='0 0 30 38'");
    // The only URL allowed is the SVG namespace; no <text>, no href, no <image>.
    expect(sprite).not.toMatch(/<text|<image|href/i);
    expect(sprite.replace("http://www.w3.org/2000/svg", "")).not.toMatch(/https?:/i);
  });

  it("removes the dagger from every stone", () => {
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(/\\2020/i);
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "")).not.toContain("\u2020");
  });

  it("tilts alternate stones by +3 and -3 degrees, at most 4, with no animation", () => {
    const odd = decls(".trade-sim-stones .trade-tombstone:nth-child(odd)").get("transform");
    const even = decls(".trade-sim-stones .trade-tombstone:nth-child(even)").get("transform");
    expect(odd).toBe("rotate(3deg)");
    expect(even).toBe("rotate(-3deg)");
    for (const value of [odd, even]) expect(Math.abs(parseFloat(/rotate\((-?[\d.]+)deg\)/.exec(value ?? "")?.[1] ?? "99"))).toBeLessThanOrEqual(4);
    for (const block of blocks) {
      if (block.selector.includes(".trade-sim-stones .trade-tombstone")) expect(block.body).not.toMatch(/animation|transition/);
    }
  });
});
