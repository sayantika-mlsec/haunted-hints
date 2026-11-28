import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
// Requirement 96: glowing scene pumpkins. Reads skeleton/shell.css as text.
const css = readFileSync("skeleton/shell.css", "utf8");
const PREFIX = "data:image/svg+xml,";

const m = new RegExp(`--hh-scene-pumpkin:\\s*url\\("(${PREFIX.replace("+", "\\+")}[^"]*)"\\)`).exec(css);
const svg = m === null ? "" : decodeURIComponent(m[1].slice(PREFIX.length));
const houseAt = css.indexOf(".hh-scene--house {");

// The value of a custom property, up to the semicolon, read from a start offset.
function value(name: string, from = 0): string {
  const r = new RegExp(`${name}:\\s*([^;]*);`).exec(css.slice(from));
  expect(r, `missing property ${name}`).not.toBeNull();
  return (r as RegExpExecArray)[1].trim();
}

// Count of images, positions and sizes of the wide list of one app (from = 0 is Trade, houseAt is Physics).
function counts(from: number, suffix = ""): { images: number; pos: number; size: number } {
  return {
    images: value(`--hh-scene-pumpkins${suffix}`, from).split(/,\s*(?=var)/).length,
    pos: value(`--hh-scene-pumpkins${suffix}-pos`, from).split(/,\s*(?=left)/).length,
    size: value(`--hh-scene-pumpkins${suffix}-size`, from).split(",").length,
  };
}

describe("Scene pumpkins (Requirement 96)", () => {
  test("the image uses the mockup colours and holds no text (96.2)", () => {
    expect(m).not.toBeNull();
    for (const colour of ["#d9641a", "#ffa64d", "#9c400c", "#4d6b2a", "#ffe27a"]) expect(svg).toContain(colour);
    // Two outer lobes in #d9641a, a body gradient, a face with a glow filter, and an orange glow.
    expect(svg.match(/<ellipse [^>]*fill='#d9641a'/g)?.length).toBe(2);
    expect(svg).toContain("radialGradient");
    expect(svg).toContain("feGaussianBlur");
    expect(svg).toContain("#ff9a3c");
    expect(svg).not.toMatch(/<text|<tspan|<title|<desc/);
  });

  test("Trade has four pumpkins and Physics has two, wide and narrow lists agree (96.1, 96.7)", () => {
    // Hand-worked: Trade positions 36, 40, 67 and 97vw give 4 entries; Physics 41 and 67vw give 2.
    expect(counts(0)).toEqual({ images: 4, pos: 4, size: 4 });
    expect(counts(houseAt)).toEqual({ images: 2, pos: 2, size: 2 });
    // Narrow windows: Trade two, Physics one.
    expect(counts(0, "-narrow")).toEqual({ images: 2, pos: 2, size: 2 });
    expect(counts(houseAt, "-narrow")).toEqual({ images: 1, pos: 1, size: 1 });
    // Every list entry is the one pumpkin image.
    for (const from of [0, houseAt]) {
      expect(value("--hh-scene-pumpkins", from).replace(/var\(--hh-scene-pumpkin\)/g, "").replace(/[,\s]/g, "")).toBe("");
    }
  });

  test("positions are about 36, 40, 67, 97 on Trade and 41, 67 on Physics (96.1)", () => {
    // Left edge = calc(P vw - half box), so P = vw part. Half box is half of the size in the same position.
    const read = (from: number): { centre: number; box: number }[] => {
      const pos = [...value("--hh-scene-pumpkins-pos", from).matchAll(/calc\(([\d.]+)vw - ([\d.]+)rem\)/g)];
      const size = [...value("--hh-scene-pumpkins-size", from).matchAll(/([\d.]+)rem [\d.]+rem/g)];
      expect(pos.length).toBe(size.length);
      return pos.map((p, i) => {
        // Half box equals the rem part of the position.
        expect(Number(p[2]) * 2).toBeCloseTo(Number(size[i][1]), 5);
        return { centre: Number(p[1]), box: Number(size[i][1]) };
      });
    };
    expect(read(0).map((p) => p.centre)).toEqual([36, 40, 67, 97]);
    expect(read(houseAt).map((p) => p.centre)).toEqual([41, 67]);
  });

  test("each pumpkin box is 1.5 to 2.75 times the 2.25rem header pumpkin, and sizes differ (96.3)", () => {
    // Hand-worked: 1.5 x 2.25 = 3.375rem and 2.75 x 2.25 = 6.1875rem.
    // Trade: 5 / 2.25 = 2.22, 3.5 / 2.25 = 1.56, 4.25 / 2.25 = 1.89, 3.75 / 2.25 = 1.67. Physics: 4.5 / 2.25 = 2.0, 3.5 / 2.25 = 1.56.
    for (const from of [0, houseAt]) {
      for (const suffix of ["", "-narrow"]) {
        const boxes = [...value(`--hh-scene-pumpkins${suffix}-size`, from).matchAll(/([\d.]+)rem [\d.]+rem/g)].map((s) => Number(s[1]));
        for (const b of boxes) {
          expect(b / 2.25).toBeGreaterThanOrEqual(1.5);
          expect(b / 2.25).toBeLessThanOrEqual(2.75);
        }
        if (suffix === "") expect(new Set(boxes).size).toBeGreaterThan(1);
      }
    }
  });

  test("the pumpkins are a layer on .hh-scene::after, not the hh-pumpkin class (96.5, 96.6)", () => {
    expect(css).toMatch(/\.hh-scene::after\s*\{[^}]*background-image:\s*var\(--hh-scene-pumpkins\)/);
    expect(css).toMatch(/\.hh-scene::after\s*\{[^}]*pointer-events:\s*none/);
    // The scene layer never reads the header pumpkin class.
    expect(/\.hh-scene::after\s*\{[^}]*hh-pumpkin/.test(css)).toBe(false);
    // The header pumpkin keeps its own rule.
    expect(css).toContain(".hh-shell__title.hh-pumpkin::before");
  });
});
