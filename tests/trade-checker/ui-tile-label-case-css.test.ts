import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile, type CssBlock } from "../helpers/css";

// Requirement 128: the labels on the Check tiles and the Simulate tiles show in normal case with normal spacing.
// Hand-worked: 0.8125 x 16 = 13px. The old `letter-spacing: 0.08em` = 0.08 x 13 = 1.04px of extra space after every letter.
// After the change it is 0, so a label such as "Risk" is drawn as "Risk", not "R I S K" with gaps and capitals.
// The CSS text is read, because jsdom has no layout. The look at 400px and 1440px, English and Bengali, is a hand check.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);

/** Every rule, with the rules inside @container and @supports blocks flattened out. @media is flattened by cssBlocks. */
function allRules(blocks: CssBlock[]): CssBlock[] {
  const out: CssBlock[] = [];
  for (const b of blocks) {
    if (b.selector.startsWith("@container") || b.selector.startsWith("@supports")) {
      out.push(...allRules(cssBlocks(b.body)));
    } else if (!b.selector.startsWith("@")) {
      out.push(b);
    }
  }
  return out;
}

const rules = allRules(cssBlocks(css));
const selectorsOf = (b: CssBlock): string[] => b.selector.split(",").map((s) => s.trim());
const LABELS = [".trade-tile-title", ".trade-sim-tile-title"];
const PARENTS = [".trade-tile", ".trade-sim-tile", ".trade-tiles", ".trade-sim-tiles", ".hh-shell__card", ".hh-root"];

/** Rules whose last compound part is one of `names` (so `.x .trade-tile-title` counts, `.trade-tile-title-x` does not). */
function rulesFor(names: string[]): CssBlock[] {
  return rules.filter((b) =>
    selectorsOf(b).some((sel) => {
      const last = sel.split(/[\s>+~]+/).pop() ?? "";
      return names.some((n) => last === n || last.startsWith(`${n}:`) || last.startsWith(`${n}.`));
    }),
  );
}

function valuesOf(blocks: CssBlock[], property: string): string[] {
  const out: string[] = [];
  for (const b of blocks) {
    for (const [p, v] of declarationsOf(b.body)) if (p === property) out.push(v);
  }
  return out;
}

describe("tile labels in normal case (Requirement 128)", () => {
  const labelRules = rulesFor(LABELS);
  const parentRules = rulesFor(PARENTS);

  it("the label rules and the parent layout rules are found", () => {
    expect(labelRules.length).toBeGreaterThan(0);
    expect(parentRules.length).toBeGreaterThan(0);
  });

  it("no label or parent rule sets text-transform other than none", () => {
    const values = valuesOf([...labelRules, ...parentRules], "text-transform");
    expect(values.filter((v) => v !== "none")).toEqual([]);
  });

  it("no label or parent rule sets letter-spacing other than 0 or normal", () => {
    const values = valuesOf([...labelRules, ...parentRules], "letter-spacing");
    expect(values.filter((v) => v !== "0" && v !== "normal")).toEqual([]);
  });

  it("the shared label rule still lists both classes, at 0.8125rem (13px)", () => {
    const shared = rules.find((b) => LABELS.every((l) => selectorsOf(b).includes(l)));
    expect(shared).toBeDefined();
    const d = new Map(declarationsOf(shared?.body ?? ""));
    expect(d.get("font-size")).toBe("0.8125rem");
  });

  it("the verdict line is not a tile label and stays uppercase", () => {
    const verdict = rules.find((b) => selectorsOf(b).includes(".trade-verdict"));
    expect(new Map(declarationsOf(verdict?.body ?? "")).get("text-transform")).toBe("uppercase");
  });
});
