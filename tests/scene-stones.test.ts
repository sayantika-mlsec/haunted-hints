import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
// Requirement 94: gravestones. Reads skeleton/shell.css as text.
const css = readFileSync("skeleton/shell.css", "utf8");
const PREFIX = "data:image/svg+xml,";

function image(name: string): string {
  const m = new RegExp(`${name}:\\s*url\\("(${PREFIX.replace("+", "\\+")}[^"]*)"\\)`).exec(css);
  expect(m, `missing image ${name}`).not.toBeNull();
  return decodeURIComponent((m as RegExpExecArray)[1].slice(PREFIX.length));
}
// The value of a custom property, up to the semicolon.
function value(name: string, from = 0): string {
  const m = new RegExp(`${name}:\\s*([^;]*);`).exec(css.slice(from));
  expect(m, `missing property ${name}`).not.toBeNull();
  return (m as RegExpExecArray)[1].trim();
}

const physics = ["arched", "cross", "rounded", "spire", "jagged", "arched-b"].map((s) => `--hh-scene-stone-${s}`);
const trade = ["arched", "cross", "jagged"].map((s) => `--hh-scene-stone-trade-${s}`);
const houseAt = css.indexOf(".hh-scene--house {");

describe("Gravestones (Requirement 94)", () => {
  test("five shapes exist: arched, cross, rounded, spire and jagged (94.1)", () => {
    // Shapes are told apart by path text: arched has a Q curve to a 14 high top, cross has the 18 high arm,
    // rounded has a flat top at y 28, spire has the point at 30 10, jagged has the 34 16 tooth.
    expect(image("--hh-scene-stone-arched")).toContain("Q14 14 30 14");
    expect(image("--hh-scene-stone-cross")).toContain("L25 18L35 18");
    expect(image("--hh-scene-stone-rounded")).toContain("L38 28Q46 28");
    expect(image("--hh-scene-stone-spire")).toContain("L30 10L");
    expect(image("--hh-scene-stone-jagged")).toContain("L34 16L");
  });

  test("count: six stones on Physics, three on Trade (94.2)", () => {
    // Physics list has 6 images, 6 positions and 6 sizes; Trade has 3 of each. 6 is within "six to seven".
    const pList = value("--hh-scene-stones", houseAt).split(/,\s*(?=var)/);
    const tList = value("--hh-scene-stones").split(/,\s*(?=var)/);
    expect(pList.length).toBe(6);
    expect(tList.length).toBe(3);
    expect(value("--hh-scene-stones-pos", houseAt).split(",").length).toBe(6);
    expect(value("--hh-scene-stones-size", houseAt).split(",").length).toBe(6);
    expect(value("--hh-scene-stones-repeat", houseAt).split(",").length).toBe(6);
    expect(value("--hh-scene-stones-pos").split(",").length).toBe(3);
    // Every listed image exists.
    for (const n of [...physics, ...trade]) expect(pList.concat(tList).join(" ")).toContain(`var(${n})`);
  });

  test("Trade stones are at the right and Physics stones in the middle (94.2)", () => {
    const t = value("--hh-scene-stones-pos");
    expect(t.match(/right \d+%/g)?.length).toBe(3);
    // Physics: 26% to 51% from the left, inside the middle 20% to 60% of the strip.
    const p = [...value("--hh-scene-stones-pos", houseAt).matchAll(/left (\d+)%/g)].map((m) => Number(m[1]));
    expect(p.length).toBe(6);
    for (const x of p) {
      expect(x).toBeGreaterThanOrEqual(20);
      expect(x).toBeLessThanOrEqual(60);
    }
  });

  test("fill per app and a 1.5 outline of rgba(185,165,225,.28) (94.1)", () => {
    for (const n of physics) {
      const svg = image(n);
      expect(svg).toContain("fill='#0a0712'");
      expect(svg).not.toContain("#0f0a1a");
    }
    for (const n of trade) {
      const svg = image(n);
      expect(svg).toContain("fill='#0f0a1a'");
      expect(svg).not.toContain("#0a0712");
    }
    for (const n of [...physics, ...trade]) {
      const svg = image(n);
      // rgb(185,165,225) at stroke-opacity .28 is rgba(185,165,225,.28).
      expect(svg).toContain("stroke='rgb(185,165,225)'");
      expect(svg).toContain("stroke-opacity='.28'");
      expect(svg).toContain("stroke-width='1.5'");
    }
  });

  test("each stone has its own tilt from -8 to 6 degrees (94.3)", () => {
    // Physics angles -8, -5, -2, 1, 4, 6; Trade angles -6, 3, 5. All inside [-8, 6].
    for (const group of [physics, trade]) {
      const angles = group.map((n) => Number(/rotate\((-?\d+(?:\.\d+)?) /.exec(image(n))?.[1]));
      for (const a of angles) {
        expect(Number.isFinite(a)).toBe(true);
        expect(a).toBeGreaterThanOrEqual(-8);
        expect(a).toBeLessThanOrEqual(6);
      }
      expect(new Set(angles).size).toBe(group.length);
    }
  });

  test("the images hold no text, gradient or filter (94.4, 94.5)", () => {
    for (const n of [...physics, ...trade]) {
      expect(image(n)).not.toMatch(/<text|<tspan|<title|<desc|Gradient|filter/);
    }
  });

  test("the old stone images are gone", () => {
    expect(css).not.toMatch(/--hh-scene-stone-[ab]\b/);
  });
});
