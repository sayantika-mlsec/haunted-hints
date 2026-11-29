import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

// Task 9.41, updated by task 10.30 (Requirement 107): in each lantern image both eyes lie inside the flame.
// Hand-worked, flame path: M28 25 Q39 36 36 44 Q34 50 28 50 Q22 50 20 44 Q17 36 28 25 Z.
// On the right curve at u = 0.9: x = 0.01*28 + 0.18*39 + 0.81*36 = 36.46, y = 0.01*25 + 0.18*36 + 0.81*44 = 42.37.
// So at y = 42 the flame spans about x = 19.5 to 36.5. The eyes sit at x = 25.5 and 30.5 with r = 1.6,
// so each eye spans 23.9 to 27.1 and 28.9 to 32.1. Both are inside.

const css = readFileSync("skeleton/theme.css", "utf8");

type Point = [number, number];

function svgOf(n: number): string {
  const re = new RegExp(`\\.hh-ghost--${n}\\s*\\{[^}]*?url\\("(data:image/svg\\+xml,[^"]*)"\\)`);
  const m = re.exec(css);
  if (m?.[1] === undefined) throw new Error(`no image for level ${n}`);
  return decodeURIComponent(m[1].slice("data:image/svg+xml,".length));
}

// Turns an M / Q / L / Z path into a polygon. Each quadratic curve is sampled at 20 points.
function polygonOf(d: string): Point[] {
  const tokens = d.match(/[MQLZ]|-?[\d.]+/g) ?? [];
  const points: Point[] = [];
  let i = 0;
  let cmd = "";
  let cur: Point = [0, 0];
  const num = (): number => Number(tokens[i++]);
  while (i < tokens.length) {
    const t = tokens[i] ?? "";
    if (/[MQLZ]/.test(t)) {
      cmd = t;
      i += 1;
      if (cmd === "Z") continue;
    }
    if (cmd === "M" || cmd === "L") {
      cur = [num(), num()];
      points.push(cur);
    } else if (cmd === "Q") {
      const c: Point = [num(), num()];
      const e: Point = [num(), num()];
      for (let s = 1; s <= 20; s += 1) {
        const u = s / 20;
        points.push([
          (1 - u) ** 2 * cur[0] + 2 * (1 - u) * u * c[0] + u * u * e[0],
          (1 - u) ** 2 * cur[1] + 2 * (1 - u) * u * c[1] + u * u * e[1],
        ]);
      }
      cur = e;
    }
  }
  return points;
}

function inside(p: Point, poly: Point[]): boolean {
  let hit = false;
  for (let a = 0, b = poly.length - 1; a < poly.length; b = a, a += 1) {
    const [xa, ya] = poly[a] as Point;
    const [xb, yb] = poly[b] as Point;
    if (ya > p[1] !== yb > p[1] && p[0] < ((xb - xa) * (p[1] - ya)) / (yb - ya) + xa) hit = !hit;
  }
  return hit;
}

describe("lantern eyes", () => {
  test("the point test is correct on a known square", () => {
    const square: Point[] = [[0, 0], [2, 0], [2, 2], [0, 2]];
    expect(inside([1, 1], square)).toBe(true);
    expect(inside([3, 1], square)).toBe(false);
  });

  test.each([1, 2, 3])("hh-ghost--%i has two eyes and both lie inside the flame", (n) => {
    const svg = svgOf(n);
    const flame = /<path d='([^']*)' fill='#7ee0b5'/.exec(svg);
    expect(flame).not.toBeNull();
    const poly = polygonOf(flame?.[1] ?? "");
    const eyes = Array.from(svg.matchAll(/<circle cx='([\d.]+)' cy='([\d.]+)' r='([\d.]+)' fill='#120e1c'/g));
    expect(eyes).toHaveLength(2);
    const [left, right] = eyes.map((m) => ({ x: Number(m[1]), y: Number(m[2]), r: Number(m[3]) }));
    expect(left?.x).toBeLessThan(right?.x ?? 0);
    expect(left?.y).toBe(right?.y);
    for (const eye of [left, right]) {
      if (eye === undefined) throw new Error("eye missing");
      // The centre and the four extreme points of the eye circle are all inside the flame.
      const probes: Point[] = [
        [eye.x, eye.y],
        [eye.x - eye.r, eye.y],
        [eye.x + eye.r, eye.y],
        [eye.x, eye.y - eye.r],
        [eye.x, eye.y + eye.r],
      ];
      for (const p of probes) expect(inside(p, poly), `${p.join(",")} in level ${n}`).toBe(true);
    }
  });

  test("no white dots and no orange handle or bars remain", () => {
    for (const n of [1, 2, 3]) {
      const svg = svgOf(n).toLowerCase();
      expect(svg).not.toContain("#f5f0e8");
      expect(svg).not.toContain("#e8b04a");
    }
  });
});
