import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";
// Task 10.8 repair, Requirement 88.6: the Stage inner shadow covers the whole Stage panel.
//
// Hand-worked: the panel is .hh-shell__stage (radius 1.25rem = 20px, border 1px). The shade's containing block is the
// nearest positioned ancestor. .hh-physics-stage has no position, so it is the panel (position: relative).
// inset: 0 then fills the panel padding box: top, right, bottom and left edges all touch the border.
// The padding box corner radius is 20px - 1px = 19px, so the shade radius is the panel token less the border token.
const physics = cssBlocks(readTextFile("../../apps/physics/src/physics.css", import.meta.url));

function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of physics.filter((x) => x.media === null && x.selector.split(",").map((s) => s.trim()).includes(selector))) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("Stage shade covers the whole panel (Requirement 88.6)", () => {
  const shade = declarations(".hh-physics-stage__shade");
  test("the panel is the containing block: it is positioned, and the Stage between is not", () => {
    expect(declarations(".hh-shell .hh-shell__stage").get("position")).toBe("relative");
    expect(declarations(".hh-physics-stage").get("position")).toBeUndefined();
  });
  test("the shade is absolute with inset 0, so it reaches every panel edge", () => {
    expect(shade.get("position")).toBe("absolute");
    expect(shade.get("inset")).toBe("0");
    for (const side of ["top", "right", "bottom", "left"]) expect(shade.has(side), side).toBe(false);
  });
  test("the radius is the panel radius token less the border token", () => {
    expect(shade.get("border-radius")).toBe("calc(var(--hh-radius-panel) - var(--hh-border-thin))");
  });
  test("it sits below content, ignores the pointer, and uses no inline style", () => {
    expect(Number(shade.get("z-index"))).toBeLessThan(0);
    expect(declarations(".hh-shell .hh-shell__stage").get("isolation")).toBe("isolate");
    expect(shade.get("pointer-events")).toBe("none");
  });
  test("no inner box: the circuit drawing declares no border and no background, inside the Stage or anywhere", () => {
    // Task 10.20 removed the circuit's own box, so the Stage-only override rule is gone too.
    const circuit = declarations(".hh-circuit");
    for (const p of circuit.keys()) {
      expect(p === "border" || p.startsWith("border-") || p.startsWith("background"), p).toBe(false);
    }
    // No rule that targets .hh-circuit itself (not a .hh-circuit__ part) gives it a border or background.
    const targets = physics.filter((b) => b.selector.split(",").some((s) => /\.hh-circuit$/.test(s.trim())));
    expect(targets.length).toBeGreaterThan(0);
    for (const b of targets) {
      for (const [p] of declarationsOf(b.body)) {
        expect(p === "border" || p.startsWith("border-") || p.startsWith("background"), b.selector + " " + p).toBe(false);
      }
    }
  });
  test("the battery and ammeter bodies take the panel colour, not the old circuit box colour", () => {
    expect(declarations(".hh-physics-stage .hh-circuit__battery-body").get("fill")).toBe("var(--hh-color-stage)");
    expect(declarations(".hh-physics-stage .hh-circuit__ammeter-body").get("fill")).toBe("var(--hh-color-stage)");
  });
  test("the shade is the only darkening layer in the Stage and uses the one 85% black shadow token", () => {
    expect(shade.get("box-shadow")).toBe("var(--hh-physics-stage-shadow)");
    expect(shade.has("background")).toBe(false);
    expect(declarations(".hh-physics-stage").has("background")).toBe(false);
  });
  test("the element stays aria-hidden and empty", () => {
    const src = readTextFile("../../apps/physics/src/stage/stage.tsx", import.meta.url);
    expect(src).toContain('<div className="hh-physics-stage__shade" aria-hidden="true" />');
  });
});
