// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Circuit } from "../../apps/physics/src/circuit/circuit";
import { circuitAccessibleName } from "../../apps/physics/src/circuit/circuit-name";
import { layoutFor } from "../../apps/physics/src/circuit/layout";
import type { Layout } from "../../apps/physics/src/circuit/layout";
import { splitLabel, textEm, IDEAL_MAX_EM } from "../../apps/physics/src/circuit/text-model";
import type { CircuitModel } from "../../apps/physics/src/circuit/types";
import { exploreCircuitModel } from "../../apps/physics/src/explore/circuits";
import { computeExplore } from "../../apps/physics/src/explore/compute";
import { EXPLORE_L2 } from "../../apps/physics/problems/explore-data";
import { CIRCUIT_TABLE } from "../../apps/physics/problems/circuit-table";
import { KEYS } from "../../apps/physics/src/keys";
import { readTextFile } from "../helpers/css";

afterEach(cleanup);

type Catalogue = Record<string, string | { text: string }>;
const EN: Catalogue = JSON.parse(readTextFile("../../apps/physics/i18n/en.json", import.meta.url));
const BN: Catalogue = JSON.parse(readTextFile("../../apps/physics/i18n/bn.json", import.meta.url));

function translator(catalogue: Catalogue): (key: string) => string {
  return (key) => {
    const entry = catalogue[key];
    if (entry === undefined) throw new Error("missing key " + key);
    return typeof entry === "string" ? entry : entry.text;
  };
}

const LANGUAGES = [
  { name: "English", t: translator(EN), first: "First bulb", second: "Second bulb" },
  { name: "Bengali", t: translator(BN), first: "প্রথম বাল্ব", second: "দ্বিতীয় বাল্ব" },
];

const decimalsFor = () => 0;
function exploreModel(side: "before" | "after"): CircuitModel {
  return exploreCircuitModel({ data: EXPLORE_L2, values: computeExplore("l2", EXPLORE_L2), side, decimalsFor });
}
function names(model: CircuitModel, t: (key: string) => string): string[] {
  const { container } = render(<Circuit model={model} t={t} />);
  return Array.from(container.querySelectorAll(".hh-bulb__name")).map((n) => n.textContent ?? "");
}

describe("visible bulb names", () => {
  test.each(LANGUAGES)("the parallel circuit names its bulbs in $name", ({ t, first, second }) => {
    // Working: the explore "after" circuit of Lesson 2 has two bulbs, so two names, first then second.
    expect(names(exploreModel("after"), t)).toEqual([first, second]);
    // The bulb that is later called the first bulb is named from the start.
    cleanup();
    expect(names(exploreModel("before"), t)).toEqual([first]);
    // The visible keys are new, carry no full stop, and the accessible keys keep theirs.
    expect(t(KEYS.circuit.bulbName.first)).not.toMatch(/[.।]$/);
    expect(t(KEYS.circuit.bulbName.second)).not.toMatch(/[.।]$/);
    expect(t(KEYS.circuit.ordinal[0] as string)).toMatch(/[.।]$/);
  });

  test("the accessible name does not change", () => {
    const named = exploreModel("after");
    const plain: CircuitModel = { ...named, bulbs: named.bulbs.map(({ nameKey: _unused, ...rest }) => rest) };
    const t = translator(EN);
    expect(circuitAccessibleName(named, t)).toBe(circuitAccessibleName(plain, t));
    expect(circuitAccessibleName(named, t)).toContain("First bulb.");
  });

  test("a circuit with no ordinal text has no name and the old geometry", () => {
    // Working: ohm-1 is one bulb with an unknown resistance; its text says "the bulb", never first or second.
    expect(CIRCUIT_TABLE["ohm-1"]?.bulbs.every((b) => b.nameKey === undefined)).toBe(true);
    const plain = layoutFor("single", 1, { idealLines: 1, ammeter: false });
    expect(plain.height).toBe(420);
    expect(plain.bulbs[0]?.label).toEqual({ x: 320, y: 160, anchor: "middle" });
    expect(plain.bulbs[0]?.name).toBeNull();
    const parallel = layoutFor("parallel", 2, { idealLines: 1, ammeter: false });
    expect(parallel.height).toBe(420);
    expect(parallel.bulbs.map((b) => b.cx)).toEqual([350, 455]);
    const model: CircuitModel = {
      arrangement: "single",
      bulbs: [{ id: "b", state: "lit", brightness: "normal", label: { kind: "unknown" } }],
      ammeterText: null,
      batteryLabel: null,
      replayToken: "t",
    };
    expect(names(model, translator(EN))).toEqual([]);
  });
});

// Boxes are in drawing units at the largest label size (32 units, the phone width), widths from the
// text model (an upper estimate), ascent 24 and descent 7 around the baseline.
const FONT = 32;
const ASCENT = 24;
const DESCENT = 7;
const WIRE_HALF = 1.5;
interface Box {
  l: number;
  r: number;
  t: number;
  b: number;
}
function textBox(text: string, x: number, y: number): Box {
  const w = textEm(text) * FONT;
  return { l: x - w / 2, r: x + w / 2, t: y - ASCENT, b: y + DESCENT };
}
function boxesTouch(a: Box, b: Box): boolean {
  return a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
}
function touchesCircle(box: Box, cx: number, cy: number, r: number): boolean {
  const nx = Math.min(Math.max(cx, box.l), box.r);
  const ny = Math.min(Math.max(cy, box.t), box.b);
  return (nx - cx) ** 2 + (ny - cy) ** 2 < r * r;
}

function checkLayout(layout: Layout, nameTexts: string[], resistance: string): void {
  const boxes: { id: string; box: Box }[] = [];
  layout.bulbs.forEach((bulb, i) => {
    if (bulb.name === null) throw new Error("bulb " + String(i) + " has no name spot");
    boxes.push({ id: "name" + String(i), box: textBox(nameTexts[i] as string, bulb.name.x, bulb.name.y) });
    boxes.push({ id: "label" + String(i), box: textBox(resistance, bulb.label.x, bulb.label.y) });
  });
  for (const { id, box } of boxes) {
    expect(box.l, id + " left").toBeGreaterThanOrEqual(0);
    expect(box.r, id + " right").toBeLessThanOrEqual(layout.width);
    expect(box.t, id + " top").toBeGreaterThanOrEqual(0);
    expect(box.b, id + " bottom").toBeLessThanOrEqual(layout.height);
    for (const s of layout.wireSegments) {
      const wire: Box = {
        l: Math.min(s.x1, s.x2) - WIRE_HALF,
        r: Math.max(s.x1, s.x2) + WIRE_HALF,
        t: Math.min(s.y1, s.y2) - WIRE_HALF,
        b: Math.max(s.y1, s.y2) + WIRE_HALF,
      };
      expect(boxesTouch(box, wire), id + " touches a wire").toBe(false);
    }
    const bat = layout.battery;
    expect(boxesTouch(box, { l: bat.x, r: bat.x + bat.width, t: bat.y, b: bat.y + bat.height }), id + " battery").toBe(false);
    const am = layout.ammeter;
    expect(touchesCircle(box, am.cx, am.cy, am.r), id + " ammeter").toBe(false);
    for (const bulb of layout.bulbs) {
      expect(touchesCircle(box, bulb.cx, bulb.cy, bulb.haloR[1]), id + " glow").toBe(false);
    }
  }
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i] as { id: string; box: Box };
      const b = boxes[j] as { id: string; box: Box };
      expect(boxesTouch(a.box, b.box), a.id + " and " + b.id + " overlap").toBe(false);
    }
  }
}

describe("named circuit layout", () => {
  test.each(LANGUAGES)("no overlap in $name at the widest text size", ({ first, second }) => {
    const ideal = splitLabel("Ideal battery", IDEAL_MAX_EM).length;
    for (const arrangement of ["parallel", "series"] as const) {
      const layout = layoutFor(arrangement, 2, { idealLines: ideal, ammeter: true, named: true });
      checkLayout(layout, [first, second], "100 \u03A9");
    }
    checkLayout(layoutFor("single", 1, { idealLines: ideal, ammeter: true, named: true }), [first], "100 \u03A9");
  });
});
