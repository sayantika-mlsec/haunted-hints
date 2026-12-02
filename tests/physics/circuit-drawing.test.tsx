// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";
import { Circuit } from "../../apps/physics/src/circuit/circuit";
import { layoutFor } from "../../apps/physics/src/circuit/layout";
import type { CircuitModel } from "../../apps/physics/src/circuit/types";
import { markerT } from "../fixtures/physics";

// Requirement 100.7: the wire width, the wire colour token, the plate count, the ammeter and the label size band.
// The drawing is 640 units wide, and a CSS length on an SVG shape counts in drawing units at 16 units to the rem.

afterEach(cleanup);

const css = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const blocks = cssBlocks(css);

function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks) {
    if (!b.selector.split(",").some((s) => s.trim() === selector)) continue;
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

const model: CircuitModel = {
  arrangement: "parallel",
  bulbs: [
    { id: "b1", state: "lit", brightness: "normal", label: { kind: "text", text: "6 \u03A9" } },
    { id: "b2", state: "lit", brightness: "normal", label: { kind: "text", text: "6 \u03A9" } },
  ],
  ammeterText: "2 A",
  batteryLabel: "6 V",
  replayToken: "static",
};

describe("circuit wires (Requirement 100.2)", () => {
  test("wires are 3 units wide, in the wire token, and the token is #8d80a8 in .hh-root", () => {
    // 3 units / 16 units to the rem = 0.1875rem.
    const wire = declarations(".hh-circuit__wire");
    expect(3 / 16).toBe(0.1875);
    expect(wire.get("stroke-width")).toBe("0.1875rem");
    expect(wire.get("stroke")).toBe("var(--hh-physics-wire)");
    const root = blocks.filter((b) => b.selector === ".hh-root");
    expect(root).toHaveLength(1);
    expect(new Map(declarationsOf(root[0].body)).get("--hh-physics-wire")).toBe("#8d80a8");
  });

  test("wires use round caps and round joins, so two separate paths meet cleanly at a corner", () => {
    // Each wire is its own "M x y L x y" path. With butt caps, two wires meeting at a right angle leave a
    // square notch of 1.5 x 1.5 units (half the 3-unit width) at the outer corner. A round cap of radius 1.5 fills it.
    const wire = declarations(".hh-circuit__wire");
    expect(wire.get("stroke-linecap")).toBe("round");
    expect(wire.get("stroke-linejoin")).toBe("round");
  });
  test("the circuit view box is 640 by 420 and the wires form a closed rectangle", () => {
    const { container } = render(<Circuit model={model} t={markerT} />);
    expect(container.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 640 420");
    // Parallel with two bulbs and no ammeter: bottom left of the battery, left side, top, bottom right
    // of the battery, and one branch per bulb, 4 + 2 = 6 pieces. The battery cuts the bottom wire in two.
    const layout = layoutFor("parallel", 2, { idealLines: 1, ammeter: false });
    expect(layout.wireSegments).toHaveLength(6);
    const bottom = layout.wireSegments.filter((s) => s.y1 === 250 && s.y2 === 250);
    expect(bottom).toHaveLength(2);
    // Vertical pieces: the left side and the two bulb branches.
    expect(layout.wireSegments.filter((s) => s.x1 === s.x2)).toHaveLength(3);
  });
});

describe("battery plates (Requirement 100.3)", () => {
  test("four plates, two long and two short, alternating", () => {
    const { container } = render(<Circuit model={model} t={markerT} />);
    const plates = Array.from(container.querySelectorAll(".hh-circuit__battery-plate"));
    expect(plates).toHaveLength(4);
    // Long plate: 22 either side of the wire = 44. Short plate: 12 either side = 24.
    const lengths = plates.map((p) => Math.abs(Number(p.getAttribute("y2")) - Number(p.getAttribute("y1"))));
    expect(lengths).toEqual([44, 24, 44, 24]);
    expect(declarations(".hh-circuit__battery-plate").get("stroke")).toBe("var(--hh-color-text)");
    expect(declarations(".hh-circuit__battery-plate").get("stroke-width")).toBe("0.1875rem");
  });
});

describe("ammeter (Requirement 100.4)", () => {
  test("radius 24, one 3-unit ring in the text token, the letter in the heading face, the answer below", () => {
    const { container } = render(<Circuit model={model} t={markerT} />);
    const circles = container.querySelectorAll(".hh-circuit__ammeter circle");
    expect(circles).toHaveLength(1);
    expect(circles[0].getAttribute("r")).toBe("24");
    const ring = declarations(".hh-circuit__ammeter-body");
    expect(ring.get("stroke")).toBe("var(--hh-color-text)");
    expect(ring.get("stroke-width")).toBe("0.1875rem");
    expect(declarations(".hh-circuit__ammeter-symbol").get("font-family")).toBe("var(--hh-font-family-heading)");
    // The reading baseline is 24 + 34 = 58 below the centre. Its box top is 58 - 0.95 x 32 = 27.6 below
    // the centre, which is more than the radius 24, so the reading is below the circle.
    const layout = layoutFor("parallel", 2, { idealLines: 1, ammeter: true });
    const a = layout.ammeter;
    expect(a.reading.y - a.cy).toBe(58);
    expect(a.reading.y - 0.95 * 32 - a.cy).toBeGreaterThan(a.r);
  });
});

describe("label size band (Requirement 100.5)", () => {
  test("labels are 16px to 24px at both ends of the Stage range, with the three sizes in rem", () => {
    // Stage 328: 32 x 328 / 640 = 16.4. Stage 480: 32 x 480 / 640 = 24.
    // Stage 481: 22 x 481 / 640 = 16.534375. Stage 698: 22 x 698 / 640 = 23.99375.
    // Stage 699: 15 x 699 / 640 = 16.3828125. Stage 1003: 15 x 1003 / 640 = 23.5078125.
    const px = (units: number, stage: number): number => (units * stage) / 640;
    for (const [units, stage, expected] of [
      [32, 328, 16.4],
      [32, 480, 24],
      [22, 481, 16.534375],
      [22, 698, 23.99375],
      [15, 699, 16.3828125],
      [15, 1003, 23.5078125],
    ] as const) {
      expect(px(units, stage)).toBeCloseTo(expected, 10);
      expect(px(units, stage)).toBeGreaterThanOrEqual(16);
      expect(px(units, stage)).toBeLessThanOrEqual(24);
    }
    expect(declarations(".hh-circuit__ammeter-text").get("font-size")).toBe("2rem");
    expect(css).toContain("@container (width > 30rem)");
    expect(css).toContain("@container (width > 43.625rem)");
    expect(css).toContain("font-size: 1.375rem");
    expect(css).toContain("font-size: 0.9375rem");
  });
});
