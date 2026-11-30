import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Each bat flies in its own height band, so the bats never overlap.
// Hand-worked ranges (min to max of the five vh values at 0, 25, 50, 75 and 100%):
//   fly-1: 6, 20, 9, 22, 13      -> 6 to 22
//   fly-4: 30, 44, 33, 46, 38    -> 30 to 46
//   fly-2: 68, 54, 70, 60, 52    -> 52 to 70
//   fly-3: 88, 80, 92, 76, 84    -> 76 to 92
// Gaps between neighbouring bands: 30 - 22 = 8, 52 - 46 = 6, 76 - 70 = 6. The smallest gap is 6vh.
const css = readTextFile("../skeleton/shell.css", import.meta.url);
const blocks = cssBlocks(css);

const EXPECTED: Record<string, number[]> = {
  "hh-bat-fly-1": [6, 20, 9, 22, 13],
  "hh-bat-fly-4": [30, 44, 33, 46, 38],
  "hh-bat-fly-2": [68, 54, 70, 60, 52],
  "hh-bat-fly-3": [88, 80, 92, 76, 84],
};

function steps(name: string): Array<{ step: string; vw: number; vh: number }> {
  const start = css.indexOf(`@keyframes ${name}`);
  expect(start, name).toBeGreaterThanOrEqual(0);
  const open = css.indexOf("{", start);
  let depth = 0;
  let end = open;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === "{") depth += 1;
    if (css[i] === "}") {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  return cssBlocks(css.slice(open + 1, end)).map((b) => {
    const transform = declarationsOf(b.body).find(([p]) => p === "transform")?.[1] ?? "";
    const m = /^translate\(\s*(-?[\d.]+)vw,\s*(-?[\d.]+)vh\s*\)$/.exec(transform);
    expect(m, `${name} ${b.selector}: ${transform}`).not.toBeNull();
    return { step: b.selector, vw: parseFloat(m![1]), vh: parseFloat(m![2]) };
  });
}

describe("bat height bands in shell.css", () => {
  test("each flight has the five steps 0, 25, 50, 75 and 100% with the agreed vh values", () => {
    for (const [name, vhs] of Object.entries(EXPECTED)) {
      const s = steps(name);
      expect(s.map((x) => x.step), name).toEqual(["0%", "25%", "50%", "75%", "100%"]);
      expect(s.map((x) => x.vh), name).toEqual(vhs);
    }
  });

  test("the vw values are unchanged", () => {
    expect(steps("hh-bat-fly-1").map((x) => x.vw)).toEqual([-15, 22, 50, 80, 115]);
    expect(steps("hh-bat-fly-2").map((x) => x.vw)).toEqual([115, 78, 48, 20, -15]);
    expect(steps("hh-bat-fly-3").map((x) => x.vw)).toEqual([-15, 25, 52, 75, 115]);
    expect(steps("hh-bat-fly-4").map((x) => x.vw)).toEqual([115, 85, 55, 28, -15]);
  });

  test("the four vh ranges are separated by at least 6vh", () => {
    const ranges = Object.keys(EXPECTED)
      .map((name) => {
        const vhs = steps(name).map((x) => x.vh);
        return { name, min: Math.min(...vhs), max: Math.max(...vhs) };
      })
      .sort((a, b) => a.min - b.min);
    expect(ranges).toHaveLength(4);
    for (let i = 1; i < ranges.length; i += 1) {
      const gap = ranges[i]!.min - ranges[i - 1]!.max;
      expect(gap, `${ranges[i - 1]!.name} to ${ranges[i]!.name}`).toBeGreaterThanOrEqual(6);
    }
  });

  test("reduced-motion positions are unchanged", () => {
    const reduced = blocks.filter((b) => b.media !== null && /prefers-reduced-motion/i.test(b.media));
    const at = (sel: string): string | undefined =>
      declarationsOf(reduced.find((b) => b.selector === sel)?.body ?? "").find(([p]) => p === "transform")?.[1];
    expect(at(".hh-bat--1")).toBe("translate(10vw, 8vh)");
    expect(at(".hh-bat--2")).toBe("translate(70vw, 28vh)");
    expect(at(".hh-bat--3")).toBe("translate(30vw, 55vh)");
    expect(at(".hh-bat--4")).toBe("translate(85vw, 78vh)");
  });
});
