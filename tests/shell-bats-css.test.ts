import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Each bat has its own looping path and its own duration, all in skeleton/shell.css.
// Hand-worked: durations 16, 19, 23 and 28 seconds are all different and all inside 15 to 30.
// A path of five steps has four moves. Step 1 to 2 of bat 1 goes from (-15vw, 6vh) to (22vw, 20vh), which differs, so it moves.
const css = readTextFile("../skeleton/shell.css", import.meta.url);
const blocks = cssBlocks(css);
const BODY_Z = 1;

const batRules = blocks.filter((b) => b.media === null && /^\.hh-bat--\d+$/.test(b.selector));
const value = (body: string, property: string): string | undefined =>
  declarationsOf(body).find(([p]) => p === property)?.[1];

// Reads "name duration delay ..." from an animation shorthand.
function parseAnimation(shorthand: string): { name: string; duration: number; delay: number } {
  const parts = shorthand.split(/\s+/);
  const times = parts.filter((p) => /^-?\d+(\.\d+)?s$/.test(p)).map((p) => parseFloat(p));
  return { name: parts[0], duration: times[0], delay: times[1] };
}

function keyframeSteps(name: string): string[] {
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
  const inner = css.slice(open + 1, end);
  return cssBlocks(inner).map((b) => value(b.body, "transform") ?? "");
}

describe("bats in shell.css", () => {
  const animations = batRules.map((r) => parseAnimation(value(r.body, "animation") ?? ""));

  test("at least three bat rules, each with its own @keyframes", () => {
    expect(batRules.length).toBeGreaterThanOrEqual(3);
    const names = animations.map((a) => a.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(css.match(new RegExp(`@keyframes ${name}\\b`, "g"))?.length).toBe(1);
  });

  test("durations are all different and within 15 to 30 seconds, delays differ, loops never end", () => {
    const durations = animations.map((a) => a.duration);
    expect(new Set(durations).size).toBe(durations.length);
    for (const d of durations) {
      expect(d).toBeGreaterThanOrEqual(15);
      expect(d).toBeLessThanOrEqual(30);
    }
    const delays = animations.map((a) => a.delay);
    expect(new Set(delays).size).toBe(delays.length);
    for (const r of batRules) expect(value(r.body, "animation")).toMatch(/\binfinite\b/);
  });

  test("each bat ignores the pointer, is at most 4rem wide and at most 0.4 opaque", () => {
    const base = blocks.find((b) => b.selector === ".hh-bat" && b.media === null);
    expect(base).toBeDefined();
    expect(value(base!.body, "pointer-events")).toBe("none");
    const width = value(base!.body, "width") ?? "";
    expect(width).toMatch(/rem$/);
    expect(parseFloat(width)).toBeLessThanOrEqual(4);
    const opacity = value(base!.body, "opacity");
    if (opacity !== undefined) expect(parseFloat(opacity)).toBeLessThanOrEqual(0.4);
    for (const r of batRules) {
      const op = value(r.body, "opacity");
      if (op !== undefined) expect(parseFloat(op)).toBeLessThanOrEqual(0.4);
      const image = decodeURIComponent(/data:image\/svg\+xml,([^"]*)"/.exec(r.body)?.[1] ?? "");
      const fills = [...image.matchAll(/fill-opacity='([\d.]+)'/g)].map((m) => parseFloat(m[1]));
      expect(fills.length).toBeGreaterThan(0);
      for (const f of fills) expect(f).toBeLessThanOrEqual(0.4);
    }
  });

  test("each path crosses outside to outside through 3 or more heights and moves at every step", () => {
    for (const { name } of animations) {
      const steps = keyframeSteps(name);
      expect(steps.length, name).toBeGreaterThanOrEqual(5);
      const points = steps.map((t) => {
        const m = /translate\(\s*(-?[\d.]+)vw,\s*(-?[\d.]+)vh\s*\)/.exec(t);
        expect(m, `${name}: ${t}`).not.toBeNull();
        return [parseFloat(m![1]), parseFloat(m![2])];
      });
      for (let i = 1; i < points.length; i += 1) {
        expect(points[i].join(), `${name} step ${i}`).not.toBe(points[i - 1].join());
      }
      const xs = points.map((p) => p[0]);
      const first = xs[0];
      const last = xs[xs.length - 1];
      expect(Math.abs(first) > 0 && (first < 0 || first > 100)).toBe(true);
      expect(last < 0 || last > 100).toBe(true);
      expect(Math.sign(first - 50)).not.toBe(Math.sign(last - 50));
      expect(new Set(points.slice(1, -1).map((p) => p[1])).size).toBeGreaterThanOrEqual(3);
    }
  });

  test("the bats container sits below the Body and no bat rule sets a z-index", () => {
    const box = blocks.find((b) => b.selector === ".hh-bats" && b.media === null);
    expect(box).toBeDefined();
    expect(value(box!.body, "position")).toBe("fixed");
    expect(parseInt(value(box!.body, "z-index") ?? "", 10)).toBeLessThan(BODY_Z);
    for (const b of blocks.filter((x) => /^\.hh-bat(--\d+)?$/.test(x.selector))) {
      expect(declarationsOf(b.body).map(([p]) => p), b.selector).not.toContain("z-index");
    }
  });

  // Wings flap. Hand-worked: 0.25s up plus 0.25s back down (alternate) = 0.5s, inside 0.3 to 0.6s.
  test("the wings flap with a 0.3 to 0.6 second beat while the bat body keeps its size", () => {
    const wingBase = blocks.find((b) => b.media === null && /\.hh-bat::before/.test(b.selector) && /\.hh-bat::after/.test(b.selector));
    expect(wingBase).toBeDefined();
    const half = parseFloat(value(wingBase!.body, "animation-duration") ?? "");
    expect(value(wingBase!.body, "animation-direction")).toBe("alternate");
    expect(value(wingBase!.body, "animation-iteration-count")).toBe("infinite");
    expect(half * 2).toBeGreaterThanOrEqual(0.3);
    expect(half * 2).toBeLessThanOrEqual(0.6);
    const names = ["::before", "::after"].map((p) => {
      const rule = blocks.find((b) => b.media === null && b.selector === `.hh-bat${p}`);
      expect(rule, p).toBeDefined();
      const fills = [...decodeURIComponent(/data:image\/svg\+xml,([^"]*)"/.exec(rule!.body)?.[1] ?? "").matchAll(/fill-opacity='([\d.]+)'/g)];
      expect(fills.length).toBeGreaterThan(0);
      for (const f of fills) expect(parseFloat(f[1])).toBeLessThanOrEqual(0.4);
      return value(rule!.body, "animation-name") ?? "";
    });
    for (const name of names) {
      expect(css.match(new RegExp(`@keyframes ${name}\\b`, "g"))?.length).toBe(1);
      const steps = keyframeSteps(name);
      expect(steps.length).toBe(2);
      expect(steps.every((s) => /^rotate\(/.test(s))).toBe(true);
    }
    // The bat element itself is never scaled or rotated by a flap, so the body keeps its size.
    for (const name of names) expect(batRules.some((r) => (value(r.body, "animation") ?? "").startsWith(name))).toBe(false);
  });

  test("no bat sits still before its delay ends: the flight fills backwards", () => {
    for (const r of batRules) expect(value(r.body, "animation")).toMatch(/\bbackwards\b/);
  });

  test("under reduced motion the wing animation is off too", () => {
    const reduced = blocks.filter((b) => b.media !== null && /prefers-reduced-motion/i.test(b.media));
    const off = reduced.find((b) => /\.hh-bat::before/.test(b.selector) && /\.hh-bat::after/.test(b.selector));
    expect(off).toBeDefined();
    expect(value(off!.body, "animation")).toBe("none");
  });

  // Hand-worked: the container z-index is 0, below the Header (1) and the Body (1), and equal to the Scene_Strip (0).
  // The container comes after the Scene_Strip in the document, so at equal order it paints in front of the strip.
  test("the container z-index is below the Header and the Body and equal to the Scene_Strip", () => {
    const z = (selector: string): number => {
      const rule = blocks.find((b) => b.selector === selector && b.media === null);
      expect(rule, selector).toBeDefined();
      return parseInt(value(rule!.body, "z-index") ?? "", 10);
    };
    const bats = z(".hh-bats");
    expect(bats).toBeLessThan(z(".hh-shell__header"));
    expect(bats).toBeLessThan(z(".hh-shell__body"));
    expect(bats).toBe(z(".hh-scene"));
  });

  test("under reduced motion the container stays in the same layer and every bat animation is off", () => {
    const reduced = blocks.filter((b) => b.media !== null && /prefers-reduced-motion/i.test(b.media));
    expect(reduced.some((b) => b.selector === ".hh-bats")).toBe(false);
    for (const r of batRules) {
      const off = reduced.find((b) => b.selector === r.selector);
      expect(off, r.selector).toBeDefined();
      expect(value(off!.body, "animation")).toBe("none");
      expect(value(off!.body, "transform")).toMatch(/^translate\(/);
    }
  });
});
