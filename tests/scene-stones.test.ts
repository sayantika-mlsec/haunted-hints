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

describe("RIP and engraved lines (repair A)", () => {
  // Two arched stones per app carry RIP as paths and two short engraved lines. Physics: arched and arched-b. Trade: trade-arched and trade-arched-b.
  const carrying = ["--hh-scene-stone-arched", "--hh-scene-stone-arched-b", "--hh-scene-stone-trade-arched", "--hh-scene-stone-trade-arched-b"];
  const others = [
    "--hh-scene-stone-cross",
    "--hh-scene-stone-rounded",
    "--hh-scene-stone-spire",
    "--hh-scene-stone-jagged",
    "--hh-scene-stone-trade-cross",
    "--hh-scene-stone-trade-jagged",
    "--hh-scene-stone-trade-rounded",
    "--hh-scene-stone-trade-spire",
  ];
  // The RIP path is the one with stroke-width 1.6, the engraved lines are the one with stroke-width 1.2.
  function parts(svg: string): { rip: string; lines: string } {
    const rip = /<g [^>]*stroke-width='1\.6'[^>]*><path d='([^']*)'\/><\/g>/.exec(svg);
    const lines = /<g [^>]*stroke-width='1\.2'[^>]*><path d='([^']*)'\/><\/g>/.exec(svg);
    expect(rip, "RIP path").not.toBeNull();
    expect(lines, "engraved lines").not.toBeNull();
    return { rip: (rip as RegExpExecArray)[1], lines: (lines as RegExpExecArray)[1] };
  }
  test("two arched stones in each app carry RIP drawn as paths, and no text element (repair A.4)", () => {
    // Physics list holds arched and arched-b, Trade list holds trade-arched and trade-arched-b.
    const pList = value("--hh-scene-stones", houseAt);
    const tList = value("--hh-scene-stones");
    expect(pList).toContain("var(--hh-scene-stone-arched)");
    expect(pList).toContain("var(--hh-scene-stone-arched-b)");
    expect(tList).toContain("var(--hh-scene-stone-trade-arched)");
    expect(tList).toContain("var(--hh-scene-stone-trade-arched-b)");
    for (const n of carrying) {
      const svg = image(n);
      const { rip } = parts(svg);
      // RIP is three letters: R, I and P. Hand-worked, counted as M commands: R 2 (outline, leg), I 3 (top serif, stem, bottom serif), P 1, so 2 + 3 + 1 = 6.
      expect(rip.match(/M/g)?.length).toBe(6);
      expect(svg).not.toMatch(/<text|<tspan/);
    }
  });
  test("RIP is readable at stone size: letters 10 units tall, at least 9px at 1024px (repair A.4)", () => {
    // The stone box is 5.5vw wide with the 60 x 80 ratio, so 1 unit = 5.5vw / 60. At 1024px: 56.32 / 60 = 0.9387px. At 1400px: 77 / 60 = 1.2833px.
    for (const n of carrying) {
      const { rip } = parts(image(n));
      // Letter height: the stem of the first letter runs from y1 to y2 (the R stem "M19.5 34V24" is 10 long).
      const stem = /^M19\.5 (\d+)V(\d+)/.exec(rip);
      expect(stem).not.toBeNull();
      const height = Number((stem as RegExpExecArray)[1]) - Number((stem as RegExpExecArray)[2]);
      expect(height).toBe(10);
      expect(height * ((5.5 * 1024) / 100 / 60)).toBeGreaterThanOrEqual(9);
      expect(height * ((5.5 * 1400) / 100 / 60)).toBeGreaterThanOrEqual(12);
      // Letters stay inside the stone body: x 19.5 to 40.5 is inside 16 to 44 (the narrowest stone, arched-b). The last letter P ends with "H34" and its bowl reaches 40.5.
      expect(rip).toContain("Q40.5");
      expect(rip.startsWith("M19.5 ")).toBe(true);
    }
  });
  test("each of those stones has two short engraved lines below RIP (repair A.4)", () => {
    for (const n of carrying) {
      const { rip, lines } = parts(image(n));
      const segs = [...lines.matchAll(/M([\d.]+) ([\d.]+)H([\d.]+)/g)].map((m) => ({ x1: Number(m[1]), y: Number(m[2]), x2: Number(m[3]) }));
      expect(segs.length).toBe(2);
      // Short: under 20 units wide. The second line is shorter than the first. Both lie below the bottom of RIP (the largest y in RIP).
      // The bottom of RIP is the start y of the first letter stem, "M19.5 34" or "M19.5 40".
      const ripBottom = Number(/^M19\.5 (\d+)/.exec(rip)?.[1]);
      expect(ripBottom).toBeGreaterThanOrEqual(34);
      for (const s of segs) {
        expect(s.x2 - s.x1).toBeLessThan(20);
        expect(s.y).toBeGreaterThan(ripBottom);
      }
      expect(segs[1].x2 - segs[1].x1).toBeLessThan(segs[0].x2 - segs[0].x1);
    }
  });
  test("the other stones carry no RIP or engraved lines", () => {
    for (const n of others) expect(image(n)).not.toMatch(/stroke-width='1\.6'|stroke-width='1\.2'/);
  });
  test("stones are opaque: the body fill has no fill-opacity and no opacity (repair A.2)", () => {
    for (const n of [...physics, ...trade]) expect(image(n)).not.toMatch(/fill-opacity|[^-]opacity='(?!\.28)/);
  });
  test("stones and fence stand on the ground band: every main stone sits at or above 1.25rem, trees and fence at 1.5rem (repair A.2)", () => {
    // The ground band is 1.5rem (24px) tall. A main stone foot is 4 / 80 of its height above the image bottom (0.3667vw), about 5px at 1400px.
    // Hand-worked at 1400px: bottom 1.25rem = 20px, foot at 25px, which is at or above the 24px ground top. At 1024px: 20 + 3.75 = 23.75px, within 0.25px.
    for (const from of [0, houseAt]) {
      for (const s of edges(from).slice(0, 6)) expect(Number.parseFloat(s.bottom)).toBeGreaterThanOrEqual(1.25);
    }
    expect(css.match(/left var\(--hh-scene-fence-x\) bottom 1\.5rem,/g)?.length).toBe(2);
    expect(css).not.toMatch(/right 6% bottom 0\.5rem|left 30% bottom 0\.5rem/);
  });
});
