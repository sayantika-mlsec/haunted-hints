// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 11.11, Requirements 140 and 141: the Stone_Area rules, read from the CSS text.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const tsx = readTextFile("../../apps/trade-checker/ui/warnings-panel.tsx", import.meta.url);
const blocks = cssBlocks(css);

function decls(selector: string): Map<string, string> {
  const found = blocks.filter((b) => b.selector === selector);
  expect(found.length, selector).toBeGreaterThan(0);
  const out = new Map<string, string>();
  for (const block of found) for (const [p, v] of declarationsOf(block.body)) out.set(p, v);
  return out;
}

interface Rule {
  selector: string;
  decls: Map<string, string>;
}

/** The rules inside an @container block, in source order, one rule per selector of a comma list. */
function containerRules(condition: string): Rule[] {
  const block = blocks.find((b) => b.selector === "@container (" + condition + ")");
  expect(block, condition).toBeDefined();
  const out: Rule[] = [];
  for (const inner of cssBlocks(block!.body)) {
    for (const selector of inner.selector.split(",")) {
      out.push({ selector: selector.trim(), decls: new Map(declarationsOf(inner.body)) });
    }
  }
  return out;
}

describe("Stone box (Requirement 141, task 11.11)", () => {
  const stone = ".trade-tombstones > .trade-tombstone";

  it("is a centred column with the art behind the text and room for the text", () => {
    const d = decls(stone);
    expect(d.get("position")).toBe("relative");
    expect(d.get("isolation")).toBe("isolate");
    expect(d.get("display")).toBe("flex");
    expect(d.get("flex-direction")).toBe("column");
    expect(d.get("align-items")).toBe("center");
    expect(d.get("text-align")).toBe("center");
    // Changed in task 11.17: a thin, tall stone (12rem minimum) with a fixed 2rem base and 0.5rem of clear space under the text.
    expect(d.get("min-height")).toBe("12rem");
    expect(d.get("padding")).toBe("0.75rem 1rem 2.5rem");
    expect(d.get("overflow")).toBe("visible");
    expect(d.get("overflow-wrap")).toBe("anywhere");
    expect(d.get("color")).toBe("var(--trade-stone-text)");
    expect(d.has("height")).toBe(false);
    expect(d.has("max-height")).toBe(false);
  });

  it("switches off the old outline: no surface, border, arch radius or ground line", () => {
    const d = decls(stone);
    expect(d.get("background")).toBe("none");
    expect(d.get("border")).toBe("0");
    expect(d.get("border-radius")).toBe("0");
    expect(decls(stone + "::after").get("display")).toBe("none");
  });

  it("paints the text above the art: the art is z-index -1 inside an isolated stone, the text sets no z-index", () => {
    expect(decls(".trade-tombstone-mark").get("z-index")).toBe("-1");
    expect(decls(stone).has("z-index")).toBe(false);
    // The RIP is in flow and above the art, and it ignores the pointer.
    expect(decls(".trade-stone-rip").get("pointer-events")).toBe("none");
    expect(decls(".trade-stone-rip").has("position")).toBe(false);
  });

  it("tilts odd stones -1.5deg and even stones +1.5deg, never more than 2deg", () => {
    expect(decls(stone + ":nth-child(odd)").get("transform")).toBe("rotate(-1.5deg)");
    expect(decls(stone + ":nth-child(even)").get("transform")).toBe("rotate(1.5deg)");
  });

  it("keeps 0.5rem at each side of the list below 30rem", () => {
    // Hand-worked (changed in task 11.17): a stone 1.5deg off vertical, 12rem = 192px tall, grows each side by
    // (192 / 2) x sin(1.5deg) = 96 x 0.0262 = 2.5px, which is under 0.5rem = 8px.
    expect(96 * Math.sin((1.5 * Math.PI) / 180)).toBeLessThan(8);
    const rules = containerRules("width < 30rem");
    expect(rules.map((r) => r.selector)).toEqual([".trade-tombstones"]);
    expect(rules[0]?.decls.get("padding-inline")).toBe("0.5rem");
    expect(decls(".trade-tombstones").get("padding")).toBe("0");
  });

  it("uses no order and no reverse direction", () => {
    expect(css).not.toMatch(/(^|[;{\s])order\s*:/);
    expect(css).not.toMatch(/-reverse/);
  });

  it("has no dagger on a Check stone: no mark content of the dagger and the markup holds no dagger", () => {
    expect(css).not.toMatch(/\.trade-tombstone-mark::before\s*\{[^}]*2020/);
    expect(tsx).not.toMatch(/2020|†/);
    expect(decls(".trade-tombstone-mark::before").get("content")).toBe('""');
  });

  it("removed the first-child card rules of group 10", () => {
    expect(css).not.toMatch(/:first-child/);
    expect(css).not.toMatch(/:not\(:first-child\)/);
  });

  it("the card keeps only the overrides it still needs (the dead transform rule is gone)", () => {
    expect(blocks.some((b) => b.selector === ".trade-verdict-card" && new Map(declarationsOf(b.body)).has("transform"))).toBe(
      false,
    );
    const mark = decls(".trade-verdict-card > .trade-tombstone-mark");
    expect(mark.get("z-index")).toBe("auto");
    expect(mark.get("box-shadow")).toBe("none");
    expect(mark.get("clip-path")).toBe("none");
    expect(mark.get("border-radius")).toBe("0");
    expect(decls(".trade-verdict-card > .trade-tombstone-mark::after").get("display")).toBe("none");
  });
});

// Changed in task 11.17: the 1 to 4 stone grid layout tests (grid columns at 30rem and 48rem, lone last stone
// centring) are removed, because the grid rules are gone. The stones are a centred wrapping flex row now. The new
// checks of the row are in ui-warning-stones-css.test.ts.
