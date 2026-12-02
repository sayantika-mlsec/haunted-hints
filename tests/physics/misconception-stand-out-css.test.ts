import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";
// The Physics "Common mistake" box stands out: label and name on their own lines, a thick start bar.
// Bar width: --hh-border-width is 2px, so calc(2px x 4) = 8px.
const blocks = cssBlocks(readTextFile("../../apps/physics/src/physics.css", import.meta.url));
const box = ".hh-physics-practise .hh-feedback__misconception";
function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.selector === selector && x.media === null)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}
describe("Physics misconception box stands out", () => {
  test("label: own line, small uppercase, no letter-spacing", () => {
    const d = declarations(`${box} .hh-feedback__label`);
    expect(d.get("display")).toBe("block");
    expect(d.get("text-transform")).toBe("uppercase");
    expect(d.get("font-size")).toBe("0.75rem");
    expect(d.get("font-weight")).toBe("600");
    expect(d.get("color")).toBe("var(--hh-color-wrong-text)");
    expect(d.has("letter-spacing")).toBe(false);
  });
  test("name: own line, large and bold", () => {
    const d = declarations(`${box} .hh-feedback__name`);
    expect(d.get("display")).toBe("block");
    expect(d.get("font-size")).toBe("1.125rem");
    expect(d.get("font-weight")).toBe("700");
    expect(d.get("line-height")).toBe("1.35");
    expect(d.get("color")).toBe("var(--hh-color-text)");
  });
  test("box: thick start bar, and no :first-child in the rules", () => {
    const d = declarations(box);
    expect(d.get("border-inline-start")).toBe("calc(var(--hh-border-width) * 4) solid var(--hh-color-wrong)");
    const mine = blocks.filter((b) => b.selector.includes("hh-feedback__misconception"));
    expect(mine.some((b) => b.selector.includes(":first-child"))).toBe(false);
  });
});
