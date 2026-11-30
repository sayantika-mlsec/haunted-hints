import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";
// Task 10.8 repair, Requirement 88.6, changed for Requirement 167: the Stage inner shadow is drawn by the panel.
//
// Hand-worked: the panel is .hh-shell__stage (radius 1.25rem = 20px, border 1px). An inset box-shadow is drawn inside the
// panel's own padding box, so it reaches the top, right, bottom and left edges and follows the radius, whatever the Stage
// child is positioned against. (The shade used to carry the shadow, but skeleton/shell.css gives .hh-physics-stage
// position: relative for the spider, so the shade's containing block was the Stage box, not the panel.)
const physics = cssBlocks(readTextFile("../../apps/physics/src/physics.css", import.meta.url));

function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of physics.filter((x) => x.media === null && x.selector.split(",").map((s) => s.trim()).includes(selector))) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("Stage shadow covers the whole panel (Requirement 88.6, 167)", () => {
  const shade = declarations(".hh-physics-stage__shade");
  const panel = declarations(".hh-shell .hh-shell__stage");
  test("the panel is positioned, makes its own stacking context and draws the shadow", () => {
    expect(panel.get("position")).toBe("relative");
    expect(panel.get("isolation")).toBe("isolate");
    expect(panel.get("box-shadow")).toBe("var(--hh-physics-stage-shadow)");
  });
  test("the shade element draws no shadow and has no placement of its own", () => {
    for (const p of ["position", "inset", "top", "right", "bottom", "left", "z-index", "border-radius", "box-shadow", "background"]) {
      expect(shade.has(p), p).toBe(false);
    }
  });
  test("it ignores the pointer", () => {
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
  test("the battery and ammeter bodies have no fill, because the wires stop at their edges", () => {
    expect(declarations(".hh-circuit__battery-body").get("fill")).toBe("none");
    expect(declarations(".hh-circuit__ammeter-body").get("fill")).toBe("none");
    expect(declarations(".hh-physics-stage .hh-circuit__battery-body").has("fill")).toBe(false);
    expect(declarations(".hh-physics-stage .hh-circuit__ammeter-body").has("fill")).toBe(false);
  });
  test("the panel is the only darkening layer in the Stage and uses the one 85% black shadow token", () => {
    expect(panel.get("box-shadow")).toBe("var(--hh-physics-stage-shadow)");
    expect(shade.has("background")).toBe(false);
    expect(declarations(".hh-physics-stage").has("background")).toBe(false);
  });
  test("the element stays aria-hidden and empty", () => {
    const src = readTextFile("../../apps/physics/src/stage/stage.tsx", import.meta.url);
    expect(src).toContain('<div className="hh-physics-stage__shade" aria-hidden="true" />');
  });
});
