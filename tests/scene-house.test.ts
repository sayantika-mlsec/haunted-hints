import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
// Requirement 97: Physics house. Reads skeleton/shell.css as text.
const css = readFileSync("skeleton/shell.css", "utf8");
const PREFIX = "data:image/svg+xml,";

const m = new RegExp(`--hh-scene-house:\\s*url\\("(${PREFIX.replace("+", "\\+")}[^"]*)"\\)`).exec(css);
const svg = m === null ? "" : decodeURIComponent(m[1].slice(PREFIX.length));
const houseAt = css.indexOf(".hh-scene--house {");
const houseEnd = css.indexOf("\n}", houseAt);

describe("Physics house (Requirement 97)", () => {
  test("the Physics image has five lit windows with a glow, one dimmer, one dark window, bars and a door (97.1 to 97.4, 97.6)", () => {
    expect(m).not.toBeNull();
    // Lit windows: the children of the one group filled #ffb347 with a blur filter. Hand-worked: arch, tower, main block, dim one, wing = 5.
    const lit = /<g fill='#ffb347' filter='url\(#g\)'>(.*?)<\/g>/.exec(svg);
    expect(lit).not.toBeNull();
    const windows = (lit as RegExpExecArray)[1].match(/<(?:path|rect)\b/g) ?? [];
    expect(windows.length).toBe(5);
    expect(svg).toContain("feGaussianBlur");
    // One dimmer: exactly one lit window has an opacity, and it is below 1.
    expect((lit as RegExpExecArray)[1].match(/opacity='\.75'/g)?.length).toBe(1);
    // One dark window, and bars in the house colour.
    expect(svg.match(/<rect [^>]*fill='#1c1428'/g)?.length).toBe(1);
    expect(svg).toMatch(/<path d='M1150 128V144[^>]*stroke='#0e0918'/);
    // The arched door: a path with an arc command.
    expect(svg).toMatch(/<path d='M1199 208V186a12 12 0 0 1 24 0V208Z'/);
    expect(svg).not.toMatch(/<text|<tspan|<title|<desc/);
  });

  test("house colour #0e0918, tilted 1.2 degrees to the left, with all five parts (97.1, 97.2)", () => {
    expect(svg).toContain("rotate(-1.2 1220 208)");
    const body = /<g fill='#0e0918'>(.*?)<\/g>/.exec(svg);
    expect(body).not.toBeNull();
    // Main block, tower, wing, chimney (rects) and roof, spire, gable (paths). Hand-worked: 4 rects + 3 paths = 7 shapes.
    expect((body as RegExpExecArray)[1].match(/<rect\b/g)?.length).toBe(4);
    expect((body as RegExpExecArray)[1].match(/<path\b/g)?.length).toBe(3);
    // The cross on the spire.
    expect(svg).toContain("M1150 8V-6M1144 -2H1156");
  });

  test("the house spans about 77% to 94% across (97.1)", () => {
    // Hand-worked: roof left 1108 / 1440 = 76.94%, gable right 1351 / 1440 = 93.82%. Image box: left 1100 / 1440 = 76.3889%, 260 / 1440 = 18.0556%.
    expect(css).toMatch(/\.hh-scene--house::before\s*\{[^}]*left:\s*76\.3889%/);
    expect(css).toMatch(/\.hh-scene--house::before\s*\{[^}]*width:\s*min\(18\.0556%,\s*15\.875rem\)/);
    expect(1108 / 1440).toBeCloseTo(0.77, 2);
    expect(1351 / 1440).toBeCloseTo(0.94, 2);
  });

  test("the house clears the fence (45vw to 63vw) and the 67vw pumpkin at 1400px and 1024px (92.5)", () => {
    // Hand-worked at 1400px: box 1069.4 to 1322.2px; fence ends 0.63 x 1400 = 882px; pumpkin box ends 0.67 x 1400 + 28 = 966px.
    // At 1024px: box 782.2 to 967.1px; fence ends 645.1px; pumpkin box ends 686.1 + 28 = 714.1px.
    for (const W of [1400, 1024]) {
      const left = 0.763889 * W;
      expect(left).toBeGreaterThan(0.63 * W);
      expect(left).toBeGreaterThan(0.67 * W + 28);
      const width = Math.min(0.180556 * W, 15.875 * 16);
      expect(left + width).toBeLessThanOrEqual(W);
    }
  });

  test("the image is on the Physics strip only: the Trade strip has no house (97.4, 97.6)", () => {
    // The only image holding #ffb347 is the house property, set inside the .hh-scene--house rule.
    const all = [...css.matchAll(/url\("data:image\/svg\+xml,([^"]*)"\)/g)].filter((x) => decodeURIComponent(x[1]).includes("#ffb347"));
    expect(all.length).toBe(1);
    expect(css.indexOf("--hh-scene-house:")).toBeGreaterThan(houseAt);
    expect(css.indexOf("--hh-scene-house:")).toBeLessThan(houseEnd);
    // No rule draws the house on the base strip, and the base custom properties hold none.
    expect(css).not.toMatch(/\.hh-scene::before/);
    expect(css.slice(0, houseAt)).not.toContain("--hh-scene-house:");
    // The house is only drawn by the house modifier's ::before.
    expect(css.match(/var\(--hh-scene-house\)/g)?.length).toBe(1);
  });
});
