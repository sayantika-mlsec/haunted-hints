import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// The Predict radio buttons are small circles with a large tap area. Read from the CSS text,
// because jsdom has no layout.
//
// Hand-worked sizes at a 16px root:
//   circle  1.25rem = 1.25 × 16 = 20px.
//   row     2.75rem = 2.75 × 16 = 44px, the tap size.
//   shared  shell rule 2.75rem = 44px, which made the circle 44px before the override.
//
// Hand-worked specificity (ids, classes + attributes + pseudo-classes, elements):
//   shared  .hh-shell :is(input[type="radio"], ...) = .hh-shell (0,1,0) + the most specific :is argument
//           input[type="radio"] (0,1,1) = (0,2,1).
//   radio   .hh-root .hh-physics-prediction .hh-physics-prediction__option input[type="radio"]
//           = three classes + one attribute + one element = (0,4,1). (0,4,1) is above (0,2,1).
//   checked the same selector plus :checked = (0,5,1).

const physicsText = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const shellText = readTextFile("../../skeleton/shell.css", import.meta.url);
const physics = cssBlocks(physicsText);
const shell = cssBlocks(shellText);
const stripped = physicsText.replace(/\/\*[\s\S]*?\*\//g, "");

const RADIO = '.hh-root .hh-physics-prediction .hh-physics-prediction__option input[type="radio"]';
const SHARED = '.hh-shell :is(input[type="checkbox"], input[type="radio"], input[type="range"])';

function specificity(selector: string): [number, number, number] {
  const arg = /^(.*?):is\((.*)\)(.*)$/.exec(selector);
  if (arg !== null) {
    const inner = (arg[2] as string).split(/,(?![^[]*\])/).map((s) => specificity(s.trim()));
    const best = inner.reduce((a, b) => (b[1] > a[1] || (b[1] === a[1] && b[2] > a[2]) ? b : a));
    const outer = specificity(`${arg[1] as string}${arg[3] as string}`);
    return [0, outer[1] + best[1], outer[2] + best[2]];
  }
  const classes = (selector.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) ?? []).length;
  const elements = selector
    .replace(/\[[^\]]*\]/g, "")
    .split(/\s+/)
    .filter((part) => /^[a-z][a-z0-9]*(?![\w-])/i.test(part) && !part.startsWith(".")).length;
  return [0, classes, elements];
}

function rule(selector: string, list = physics) {
  const found = list.filter((b) => b.selector === selector && b.media === null);
  expect(found, selector).toHaveLength(1);
  return new Map(declarationsOf((found[0] as { body: string }).body));
}

describe("Predict radio circle", () => {
  it("is scoped to the prediction group and beats the shared shell rule in specificity", () => {
    expect(specificity(SHARED)).toEqual([0, 2, 1]);
    expect(specificity(RADIO)).toEqual([0, 4, 1]);
    expect(specificity(`${RADIO}:checked`)).toEqual([0, 5, 1]);
    expect(RADIO.includes(".hh-physics-prediction")).toBe(true);
  });

  it("is 1.25rem (20px at a 16px root) wide and tall, with no margin and no native look", () => {
    const d = rule(RADIO);
    expect(d.get("appearance")).toBe("none");
    expect(d.get("box-sizing")).toBe("border-box");
    expect(d.get("margin")).toBe("0");
    for (const property of ["width", "height", "min-width", "min-height"]) {
      expect(d.get(property), property).toBe("1.25rem");
    }
    expect(Number.parseFloat("1.25") * 16).toBe(20);
    expect(d.get("border-radius")).toBe("50%");
  });

  it("is dark when unchecked, from the field fill and the control border tokens", () => {
    const d = rule(RADIO);
    expect(d.get("background")).toBe("var(--hh-color-field)");
    expect(d.get("border")).toBe("var(--hh-border-width) solid var(--hh-color-control-border)");
  });

  it("is the primary orange when checked", () => {
    const d = rule(`${RADIO}:checked`);
    expect(d.get("background")).toBe("var(--hh-color-primary)");
    expect(d.get("border-color")).toBe("var(--hh-color-primary)");
  });

  it("keeps the focus ring rule", () => {
    const d = rule('.hh-root input[type="radio"]:focus-visible');
    expect(d.get("outline")).toBe("3px solid var(--hh-color-focus-ring)");
    expect(d.get("outline-offset")).toBe("3px");
    expect(stripped).not.toMatch(/outline\s*:\s*(none|0)\b/);
  });
});

describe("Predict option row", () => {
  it("is at least 2.75rem (44px at a 16px root) tall and holds the covering layer", () => {
    const d = rule(".hh-physics-prediction__option");
    expect(d.get("min-height")).toBe("2.75rem");
    expect(Number.parseFloat("2.75") * 16).toBe(44);
    expect(d.get("position")).toBe("relative");
    expect(d.get("display")).toBe("flex");
  });

  it("has a label that fills the row and an empty ::after that covers the whole row", () => {
    const label = rule(".hh-physics-prediction__option label");
    expect(label.get("flex")).toBe("1 1 auto");
    expect(label.get("align-self")).toBe("stretch");
    const after = rule(".hh-physics-prediction__option label::after");
    expect(after.get("content")).toBe('""');
    expect(after.get("position")).toBe("absolute");
    expect(after.get("inset")).toBe("0");
  });
});

describe("Predict radio rules stay plain", () => {
  const mine = physics.filter((b) => b.selector.includes(".hh-physics-prediction__option"));

  it("holds the circle, the checked circle, the row, the label and the ::after rules", () => {
    expect(mine.map((b) => b.selector).sort()).toEqual(
      [
        ".hh-physics-prediction__option",
        ".hh-physics-prediction__option label",
        ".hh-physics-prediction__option label::after",
        RADIO,
        `${RADIO}:checked`,
      ].sort(),
    );
  });

  it("has no transition, no order, no -reverse, no px and no literal colour in those rules", () => {
    for (const b of mine) {
      for (const [property, value] of declarationsOf(b.body)) {
        expect(property, b.selector).not.toBe("transition");
        expect(property, b.selector).not.toBe("order");
        expect(property, b.selector).not.toMatch(/^animation/);
        expect(value, b.selector).not.toContain("-reverse");
        expect(value, b.selector).not.toMatch(/\d\s*px\b/);
        expect(value.replace(/var\([^)]*\)/g, ""), b.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
      }
    }
  });

  it("draws the circle without an inline style and keeps the one @keyframes", () => {
    const source = readFileSync(
      fileURLToPath(new URL("../../apps/physics/src/explore/prediction-group.tsx", import.meta.url)),
      "utf8",
    );
    expect(source).not.toMatch(/style\s*=/);
    expect(stripped.match(/@keyframes/g) ?? []).toHaveLength(1);
  });

  it("leaves the bats alone", () => {
    for (const b of mine) expect(b.selector).not.toContain("hh-bat");
  });
});

describe("shared shell rule stays", () => {
  it("still gives checkboxes, sliders and Trade radios the 2.75rem (44px) size and the margin", () => {
    const d = rule(SHARED, shell);
    expect(d.get("min-width")).toBe("2.75rem");
    expect(d.get("min-height")).toBe("2.75rem");
    expect(d.get("margin")).toBe("var(--hh-space-unit)");
    expect(Number.parseFloat("2.75") * 16).toBe(44);
  });
});
