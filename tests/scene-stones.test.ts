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
const trade = ["arched", "cross", "jagged", "rounded", "spire", "arched-b"].map((s) => `--hh-scene-stone-trade-${s}`);
const houseAt = css.indexOf(".hh-scene--house {");
// Left edges (vw) and widths (vw) of every stone in a list, read from the position and size lists.
function edges(from = 0): { left: number; width: number; bottom: string }[] {
  const pos = [...value("--hh-scene-stones-pos", from).matchAll(/left ([\d.]+)vw bottom ([\d.]+rem)/g)];
  const size = [...value("--hh-scene-stones-size", from).matchAll(/([\d.]+)vw [\d.]+vw/g)];
  expect(pos.length).toBe(size.length);
  return pos.map((p, i) => ({ left: Number(p[1]), width: Number(size[i][1]), bottom: p[2] }));
}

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

  test("count: six stones on Physics, six plus three smaller on Trade (94.2)", () => {
    // Physics list has 6 images, 6 positions and 6 sizes. Trade has 6 main stones plus 3 small ones, so 9 of each.
    // 6 is within "six to seven".
    const pList = value("--hh-scene-stones", houseAt).split(/,\s*(?=var)/);
    const tList = value("--hh-scene-stones").split(/,\s*(?=var)/);
    expect(pList.length).toBe(6);
    expect(tList.length).toBe(9);
    expect(value("--hh-scene-stones-pos", houseAt).split(",").length).toBe(6);
    expect(value("--hh-scene-stones-size", houseAt).split(",").length).toBe(6);
    expect(value("--hh-scene-stones-repeat", houseAt).split(",").length).toBe(6);
    expect(value("--hh-scene-stones-pos").split(",").length).toBe(9);
    expect(value("--hh-scene-stones-size").split(",").length).toBe(9);
    expect(value("--hh-scene-stones-repeat").split(",").length).toBe(9);
    // Every listed image exists.
    for (const n of [...physics, ...trade]) expect(pList.concat(tList).join(" ")).toContain(`var(${n})`);
  });

  test("the main group spans 17vw to 43vw on both apps, at 1400px and 1024px (94.2)", () => {
    // Hand-worked: six stones, each 5.5vw wide, left edges 17 + 4.1k for k = 0..5, i.e. 17, 21.1, 25.2, 29.3, 33.4, 37.5.
    // Step check: (26 - 5.5) / 5 = 4.1. Rightmost right edge: 37.5 + 5.5 = 43. Leftmost left edge: 17.
    // At 1400px: 17vw = 238px, 43vw = 602px. At 1024px: 17vw = 174.08px, 43vw = 440.32px.
    for (const from of [0, houseAt]) {
      const main = edges(from).slice(0, 6);
      expect(main.length).toBe(6);
      main.forEach((s, k) => {
        expect(s.width).toBe(5.5);
        expect(s.left).toBeCloseTo(17 + 4.1 * k, 5);
      });
      const leftEdge = Math.min(...main.map((s) => s.left));
      const rightEdge = Math.max(...main.map((s) => s.left + s.width));
      expect(leftEdge).toBeCloseTo(17, 5);
      expect(rightEdge).toBeCloseTo(43, 5);
      for (const w of [1400, 1024]) {
        expect(leftEdge * (w / 100)).toBeCloseTo(w === 1400 ? 238 : 174.08, 2);
        expect(rightEdge * (w / 100)).toBeCloseTo(w === 1400 ? 602 : 440.32, 2);
      }
    }
  });

  test("only Trade draws three smaller stones, higher on the right hill (94.2)", () => {
    // Trade stones 7 to 9: left edges 74, 76 and 93vw, 3.5vw wide (against 5.5vw), so the last ends at 93 + 3.5 = 96.5vw, inside 100vw.
    // Raised 5rem, 5.25rem and 6rem, above the main group (0.5rem or 0.25rem).
    const t = edges();
    expect(t.length).toBe(9);
    const small = t.slice(6);
    expect(small.map((s) => s.left)).toEqual([74, 76, 93]);
    for (const s of small) {
      expect(s.width).toBe(3.5);
      expect(s.width).toBeLessThan(5.5);
      expect(s.left + s.width).toBeLessThanOrEqual(100);
    }
    expect(small.map((s) => s.bottom)).toEqual(["5rem", "5.25rem", "6rem"]);
    // Physics has only the six main stones.
    expect(edges(houseAt).length).toBe(6);
  });

  test("below 40rem each app shows one stone (94.2)", () => {
    // The narrow lists hold one image, one position and one size, for the default (Trade) and for Physics.
    for (const from of [0, houseAt]) {
      expect(value("--hh-scene-stones-narrow", from).split(/,\s*(?=var)/).length).toBe(1);
      expect(value("--hh-scene-stones-narrow-pos", from).split(",").length).toBe(1);
      expect(value("--hh-scene-stones-narrow-size", from).split(",").length).toBe(1);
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
