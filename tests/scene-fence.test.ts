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
    expect(css.match(/left var\(--hh-scene-fence-x\) bottom 0,/g)?.length).toBe(2);
    expect(css.match(/-repeat\), no-repeat, no-repeat, no-repeat, no-repeat, no-repeat;/g)?.length).toBe(2);
  });
});
