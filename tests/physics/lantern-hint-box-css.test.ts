import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 10.30 (Requirement 107.7): the lantern hint box. jsdom has no layout, so the CSS text is read.
//
// Hand-worked figures:
// - Lantern size: 56 by 76 units / 16 = 3.5rem by 4.75rem.
// - Heading letter spacing: 0.4px / 16 = 0.025rem. Timing line: 13px / 16 = 0.8125rem.
// - Fill opacity rises 0.33, 0.66, 1 at hint levels 1, 2, 3 (one third, two thirds, full).
// - Flame right edge: quadratic (28,25) (39,36) (36,44) at u = 0.9 gives
//   x = 0.01*28 + 0.18*39 + 0.81*36 = 36.46 and y = 0.01*25 + 0.18*36 + 0.81*44 = 42.37,
//   so at y = 42 the flame spans about 19.5 to 36.5. Eyes at x = 25.5 and 30.5, r = 1.6, span 23.9 to 32.1: inside.

const physics = cssBlocks(readTextFile("../../apps/physics/src/physics.css", import.meta.url));
const themeText = readTextFile("../../skeleton/theme.css", import.meta.url);
const shell = cssBlocks(readTextFile("../../skeleton/shell.css", import.meta.url));

function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of physics.filter((x) => x.selector === selector && x.media === null)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

type Point = [number, number];

function svgOf(n: number): string {
  const re = new RegExp(`\\.hh-ghost--${n}\\s*\\{[^}]*?url\\("(data:image/svg\\+xml,[^"]*)"\\)`);
  const m = re.exec(themeText);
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

describe("Physics hint box values (Requirement 107.1, 107.3, 107.5)", () => {
  test("the box: thin dashed border token, faint background, padding, gap, radius", () => {
    const d = declarations(".hh-physics-practise .hh-feedback__hint");
    expect(d.get("border")).toBe("var(--hh-border-thin) dashed var(--hh-hint-border)");
    expect(d.get("background")).toBe("var(--hh-physics-hint-background)");
    expect(d.get("padding")).toBe("1rem 1.125rem");
    expect(d.get("column-gap")).toBe("1rem");
    const root = declarations(".hh-root");
    expect(root.get("--hh-hint-border")).toBe("rgba(126, 224, 181, 0.4)");
    expect(root.get("--hh-physics-hint-background")).toBe("rgba(126, 224, 181, 0.07)");
    const radius = physics.find((b) => b.selector.includes(".hh-physics-practise .hh-feedback__hint") && b.body.includes("--hh-radius-box"));
    expect(radius).toBeDefined();
  });

  test("the heading: 0.75rem, uppercase, 0.025rem letter spacing, correct colour", () => {
    const d = declarations(".hh-physics-practise .hh-feedback__hint .hh-feedback__heading");
    expect(d.get("font-size")).toBe("0.75rem");
    expect(d.get("text-transform")).toBe("uppercase");
    expect(d.get("letter-spacing")).toBe("0.025rem");
    expect(d.get("color")).toBe("var(--hh-color-correct)");
  });

  test("the hint text: 1rem with line height 1.5", () => {
    const d = declarations(".hh-physics-practise .hh-feedback__hint .hh-feedback__text");
    expect(d.get("font-size")).toBe("1rem");
    expect(d.get("line-height")).toBe("1.5");
  });

  test("the lantern is 3.5rem by 4.75rem", () => {
    const d = declarations(".hh-physics-practise .hh-feedback__hint .hh-ghost");
    expect(d.get("width")).toBe("3.5rem");
    expect(d.get("height")).toBe("4.75rem");
  });

  test("the timing line is 0.8125rem in the faint token", () => {
    const d = declarations(".hh-physics-hint-note__timing");
    expect(d.get("font-size")).toBe("0.8125rem");
    expect(d.get("color")).toBe("var(--hh-color-faint)");
  });
});

describe("Lantern artwork at the three levels (Requirement 107.2, 107.4)", () => {
  test("the three images differ", () => {
    expect(new Set([svgOf(1), svgOf(2), svgOf(3)]).size).toBe(3);
  });

  test.each([
    [1, "0.33"],
    [2, "0.66"],
    [3, "1"],
  ])("level %i: viewBox, colours and fill opacity %s", (n, opacity) => {
    const svg = svgOf(n);
    expect(svg).toContain("viewBox='0 0 56 76'");
    expect(svg).toContain("stroke='#5e5378'");
    expect(svg).toMatch(/<path d='[^']*' fill='#7ee0b5' fill-opacity='[\d.]+'/);
    expect(svg).toMatch(/<path d='[^']*' fill='#dcfff1'/);
    expect(svg).not.toContain("<text");
    // Every shape except the soft glow circle carries the level opacity.
    const shapes = Array.from(svg.matchAll(/<(?:rect|path|circle)\b[^>]*>/g)).map((m) => m[0]);
    const glow = shapes.filter((s) => s.startsWith("<circle cx='28' cy='42' r='26'"));
    expect(glow).toHaveLength(1);
    for (const s of shapes.filter((x) => !glow.includes(x))) {
      expect(s, s).toContain(`fill-opacity='${opacity}'`);
    }
  });

  test.each([1, 2, 3])("level %i: both eyes #120e1c lie inside the flame and are visible", (n) => {
    const svg = svgOf(n);
    const flame = /<path d='([^']*)' fill='#7ee0b5'/.exec(svg);
    expect(flame).not.toBeNull();
    const poly = polygonOf(flame?.[1] ?? "");
    const eyes = Array.from(svg.matchAll(/<circle cx='([\d.]+)' cy='([\d.]+)' r='([\d.]+)' fill='#120e1c' fill-opacity='([\d.]+)'/g));
    expect(eyes).toHaveLength(2);
    for (const m of eyes) {
      const [x, y, r] = [Number(m[1]), Number(m[2]), Number(m[3])];
      expect(Number(m[4])).toBeGreaterThanOrEqual(0.33);
      const probes: Point[] = [[x, y], [x - r, y], [x + r, y], [x, y - r], [x, y + r]];
      for (const p of probes) expect(inside(p, poly), `${p.join(",")} in level ${n}`).toBe(true);
    }
  });
});

describe("Reduced motion (Requirement 107.6)", () => {
  test("the flame animation is off under prefers-reduced-motion", () => {
    const b = shell.find((x) => x.selector === ".hh-ghost" && (x.media ?? "").includes("prefers-reduced-motion: reduce"));
    expect(b).toBeDefined();
    expect(new Map(declarationsOf(b?.body ?? "")).get("animation")).toBe("none");
  });
});
