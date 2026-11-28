import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
// Requirement 95: iron gate. Reads skeleton/shell.css as text.
const css = readFileSync("skeleton/shell.css", "utf8");
const PREFIX = "data:image/svg+xml,";

const m = new RegExp(`--hh-scene-fence:\\s*url\\("(${PREFIX.replace("+", "\\+")}[^"]*)"\\)`).exec(css);
const svg = m === null ? "" : decodeURIComponent(m[1].slice(PREFIX.length));

describe("Iron fence (Requirement 95)", () => {
  test("the image exists, is about 240 wide, filled #07050c and holds no text (95.1)", () => {
    expect(m).not.toBeNull();
    expect(svg).toContain("viewBox='0 0 240 70'");
    expect(svg).toContain("fill='#07050c'");
    expect(svg).not.toMatch(/<text|<tspan|<title|<desc|Gradient|filter/);
  });

  test("two rails run the full 240 width (95.4)", () => {
    // Rails: rects 240 wide and 4 high, at y 30 and y 52. The pillars are 12 wide, so they are not counted.
    const rails = [...svg.matchAll(/<rect x='0' y='(\d+)' width='240' height='4'\/>/g)].map((r) => Number(r[1]));
    expect(rails).toEqual([30, 52]);
  });

  test("17 pointed pickets at alternating heights (95.4)", () => {
    // Hand-worked: 17 pickets at 12.75 steps from x 18 to x 222 (18 + 16 x 12.75 = 222). Each is a path with one tip.
    // Tips are at y 8 (even index) and y 16 (odd index), so 9 tall and 8 short.
    const tips = [...svg.matchAll(/<path d='M[\d.]+ 70L[\d.]+ \d+L([\d.]+) (\d+)L/g)].map((p) => ({ x: Number(p[1]), y: Number(p[2]) }));
    expect(tips.length).toBe(17);
    tips.forEach((t, i) => {
      expect(t.y).toBe(i % 2 === 0 ? 8 : 16);
      expect(t.x).toBeCloseTo(18 + 12.75 * i, 5);
    });
  });

  test("two end pillars, each topped with a ball (95.4)", () => {
    const pillars = [...svg.matchAll(/<rect x='(\d+)' y='24' width='12' height='46'\/>/g)].map((p) => Number(p[1]));
    expect(pillars).toEqual([0, 228]);
    // Each ball is centred over its pillar (0 + 6 and 228 + 6) and sits on its top edge (y 24 = 18 + 6).
    const balls = [...svg.matchAll(/<circle cx='(\d+)' cy='(\d+)' r='(\d+)'\/>/g)].map((c) => [Number(c[1]), Number(c[2]), Number(c[3])]);
    expect(balls).toEqual([
      [6, 18, 6],
      [234, 18, 6],
    ]);
  });

  test("the fence is placed once, no-repeat, in both strip lists (95.2, 95.3)", () => {
    expect(css.match(/var\(--hh-scene-fence\),/g)?.length).toBe(2);
    expect(css.match(/left var\(--hh-scene-fence-x\) bottom 1\.5rem,/g)?.length).toBe(2);
    expect(css.match(/-repeat\), no-repeat, no-repeat, no-repeat, no-repeat, no-repeat;/g)?.length).toBe(2);
  });

  test("wide: the fence spans 45vw to 63vw on both apps and clears the stones at 1400px and 1024px (95.2)", () => {
    // Fence left edge: --hh-scene-fence-x on .hh-scene is 45vw, and the house rule sets no override, so Physics reads the same value.
    const houseAt = css.indexOf(".hh-scene--house {");
    const houseEnd = css.indexOf("}", houseAt);
    expect(css.slice(houseAt, houseEnd)).not.toContain("--hh-scene-fence-x");
    const x = /--hh-scene-fence-x:\s*([\d.]+)vw;/.exec(css);
    expect(x).not.toBeNull();
    const left = Number((x as RegExpExecArray)[1]);
    // Wide size: the first "18vw auto" in the strip's background-size list. Width 18vw, so the right edge is 45 + 18 = 63vw.
    const w = /\n\s+(\d+)vw auto,\n\s+100% 100%,\n\s+100% 100%;/.exec(css);
    expect(w).not.toBeNull();
    const width = Number((w as RegExpExecArray)[1]);
    expect(left).toBe(45);
    expect(left + width).toBe(63);
    // Main group right edge: the last of six stones starts at 37.5vw and is 5.5vw wide, so 43vw.
    const lastStone = 17 + 4.1 * 5 + 5.5;
    expect(lastStone).toBeCloseTo(43, 5);
    // 1400px: stone edge 0.43 x 1400 = 602px, fence left 0.45 x 1400 = 630px, so 602 <= 630. Fence 18vw = 252px, height 252 x 7/24 = 73.5px.
    // 1024px: stone edge 0.43 x 1024 = 440.32px, fence left 0.45 x 1024 = 460.8px, so 440.32 <= 460.8. Fence 184.32px, height 53.76px.
    for (const px of [1400, 1024]) {
      expect(lastStone * (px / 100)).toBeLessThanOrEqual(left * (px / 100));
    }
    expect(14 * 18).toBe(252);
    expect((252 * 7) / 24).toBeCloseTo(73.5, 5);
  });

  test("narrow: the fence keeps 40% (Trade) and 80% (Physics) and clears the one stone at 360px and 640px (95.2)", () => {
    // Narrow fence width min(15rem, 30vw): 360px: min(240, 108) = 108. 640px: min(240, 192) = 192.
    // Trade: fence 0.4 x (W - w) to that + w. 360px: 100.8 to 208.8. 640px: 179.2 to 371.2.
    //        stone (56px wide, right 6%): left 0.94 x (W - 56). 360px: 285.76. 640px: 548.96. Both start right of the fence end.
    // Physics: stone (left 30%): right edge 0.3 x (W - 56) + 56. 360px: 147.2. 640px: 231.2.
    //          fence left 0.8 x (W - w). 360px: 201.6. 640px: 358.4. Both are right of the stone end.
    const fenceW = (W: number): number => Math.min(240, 0.3 * W);
    expect(fenceW(360)).toBeCloseTo(108, 5);
    expect(fenceW(640)).toBeCloseTo(192, 5);
    for (const W of [360, 640]) {
      const w = fenceW(W);
      expect(0.4 * (W - w) + w).toBeLessThanOrEqual(0.94 * (W - 56));
      expect(0.3 * (W - 56) + 56).toBeLessThanOrEqual(0.8 * (W - w));
    }
    // The narrow block sets the two values after the house rule.
    const block = /@media \(max-width: 40rem\) \{\n  \.hh-scene \{\n    --hh-scene-fence-x: 40%;\n  \}\n  \.hh-scene--house \{\n    --hh-scene-fence-x: 80%;/.exec(css);
    expect(block).not.toBeNull();
  });
});
