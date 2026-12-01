import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Task 3.5: scenery rules, read from the CSS text of skeleton/shell.css and the two scene SVG files.
// Hand-worked: the Body sits at z-index 1. The scenery (strip, bats container, spider) sits at 0, and 0 < 1, so it is behind.
// Outdated wording, current approved behaviour tested here: the task says the bats sit above the Body while they move.
// The group 9/10 change put the bats container at z-index 0, behind the Body, in both modes, with no z-index in the
// reduced-motion block. This test checks that current rule. The fog drift keyframes live in the scene SVG
// files (not in shell.css), so the fog check reads those files. The lantern flicker is in shell.css.
const css = readTextFile("../skeleton/shell.css", import.meta.url);
const blocks = cssBlocks(css);
const norm = (s: string): string => s.replace(/\s+/g, " ").trim();
const selectorsOf = (b: { selector: string }): string[] => b.selector.split(",").map(norm);
const base = blocks.filter((b) => b.media === null);
const reduced = blocks.filter((b) => b.media !== null && b.media.includes("prefers-reduced-motion: reduce"));
const declsFor = (list: typeof blocks, selector: string): Array<[string, string]> =>
  list.filter((b) => selectorsOf(b).includes(selector)).flatMap((b) => declarationsOf(b.body));
const valueFor = (list: typeof blocks, selector: string, property: string): string | undefined =>
  declsFor(list, selector).find(([p]) => p === property)?.[1];

const BODY_Z = Number(valueFor(base, ".hh-shell__body", "z-index"));
const SCENERY = [".hh-scene", ".hh-bats", ".hh-bat", ".hh-physics-spider"];

describe("scenery classes in shell.css", () => {
  test("the Body is at z-index 1", () => {
    expect(BODY_Z).toBe(1);
  });

  for (const selector of SCENERY) {
    test(`${selector} ignores the pointer`, () => {
      expect(valueFor(base, selector, "pointer-events")).toBe("none");
    });
  }

  test("the strip, the bats container and the spider have a z-index below the Body", () => {
    for (const selector of [".hh-scene", ".hh-bats", ".hh-physics-spider"]) {
      const z = valueFor(base, selector, "z-index");
      expect(z, selector).toBeDefined();
      expect(Number(z), selector).toBeLessThan(BODY_Z);
    }
  });

  test("no single bat rule sets a z-index, and the reduced-motion block sets none either", () => {
    for (const b of base) {
      if (selectorsOf(b).some((s) => s.startsWith(".hh-bat") && s !== ".hh-bats")) {
        expect(declarationsOf(b.body).map(([p]) => p), b.selector).not.toContain("z-index");
      }
    }
    for (const b of reduced) expect(declarationsOf(b.body).map(([p]) => p), b.selector).not.toContain("z-index");
  });
});

describe("motion in shell.css", () => {
  const names = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);

  test("shell.css holds the bat and lantern keyframes", () => {
    expect(names).toEqual(
      expect.arrayContaining([
        "hh-bat-flap-left",
        "hh-bat-flap-right",
        "hh-bat-fly-1",
        "hh-bat-fly-2",
        "hh-bat-fly-3",
        "hh-bat-fly-4",
        "hh-lantern-flicker",
      ]),
    );
  });

  // Every selector that starts an animation with a keyframes name must be set to animation: none in a reduced-motion block.
  for (const name of names) {
    test(`@keyframes ${name} is switched off in a reduced-motion block`, () => {
      const users = base
        .filter((b) => declarationsOf(b.body).some(([p, v]) => (p === "animation" || p === "animation-name") && v.split(/\s+/).includes(name)))
        .flatMap(selectorsOf);
      expect(users.length, name).toBeGreaterThan(0);
      for (const selector of users) expect(valueFor(reduced, selector, "animation"), `${name} via ${selector}`).toBe("none");
    });
  }
});

describe("fog drift in the scene files", () => {
  for (const file of ["scene-trade.svg", "scene-physics.svg"]) {
    test(`${file} has the drift keyframes and a reduced-motion off rule`, () => {
      const svg = readTextFile(`../skeleton/assets/${file}`, import.meta.url);
      expect(svg).toContain("@keyframes drift");
      expect(svg).toContain("@media (prefers-reduced-motion:reduce){.fog{animation:none}}");
    });
  }
});
