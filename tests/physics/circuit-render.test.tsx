// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Circuit } from "../../apps/physics/src/circuit/circuit";
import { circuitAccessibleName } from "../../apps/physics/src/circuit/circuit-name";
import type { Arrangement, BulbModel, BulbState, Brightness, CircuitModel } from "../../apps/physics/src/circuit/types";
import { KEYS } from "../../apps/physics/src/keys";
import { markerT } from "../fixtures/physics";

afterEach(cleanup);

function bulb(id: string, state: BulbState, brightness: Brightness, label: BulbModel["label"]): BulbModel {
  return { id, state, brightness, label };
}

function model(
  arrangement: Arrangement,
  bulbs: BulbModel[],
  ammeterText: string | null,
  replayToken: string,
): CircuitModel {
  return { arrangement, bulbs, ammeterText, replayToken };
}

function single(state: BulbState, brightness: Brightness): CircuitModel {
  return model("single", [bulb("b1", state, brightness, { kind: "text", text: "6 \u03A9" })], null, "static");
}

function renderSvg(m: CircuitModel): SVGSVGElement {
  const { container } = render(<Circuit model={m} t={markerT} />);
  const svg = container.querySelector("svg");
  if (svg === null) throw new Error("no svg");
  return svg;
}

function bulbElement(svg: SVGSVGElement): Element {
  const g = svg.querySelector(".hh-bulb");
  if (g === null) throw new Error("no bulb");
  return g;
}

function childClasses(g: Element): string {
  return Array.from(g.children)
    .map((c) => c.getAttribute("class") ?? "")
    .join("|");
}

const LOOKS: [BulbState, Brightness][] = [
  ["dark", "normal"],
  ["flicker", "normal"],
  ["lit", "normal"],
  ["lit", "bright"],
];

describe("Circuit render", () => {
  test("one svg with role img and the accessible name of the model", () => {
    const m = model(
      "series",
      [
        bulb("b1", "lit", "normal", { kind: "text", text: "6 \u03A9" }),
        bulb("b2", "dark", "normal", { kind: "unknown" }),
      ],
      "1 A",
      "static",
    );
    const { container } = render(<Circuit model={m} t={markerT} />);
    const svgs = container.querySelectorAll("svg");
    expect(svgs).toHaveLength(1);
    const svg = svgs[0] as SVGSVGElement;
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe(circuitAccessibleName(m, markerT));
  });

  test("bulb classes follow the state and the bright modifier", () => {
    expect(bulbElement(renderSvg(single("dark", "normal"))).getAttribute("class")).toBe("hh-bulb hh-bulb--dark");
    cleanup();
    expect(bulbElement(renderSvg(single("flicker", "normal"))).getAttribute("class")).toBe("hh-bulb hh-bulb--flicker");
    cleanup();
    expect(bulbElement(renderSvg(single("lit", "normal"))).getAttribute("class")).toBe("hh-bulb hh-bulb--lit");
    cleanup();
    expect(bulbElement(renderSvg(single("lit", "bright"))).getAttribute("class")).toBe(
      "hh-bulb hh-bulb--lit hh-bulb--bright",
    );
  });

  test("the four looks have pairwise different child class sets", () => {
    const sets = LOOKS.map(([state, brightness]) => {
      const s = childClasses(bulbElement(renderSvg(single(state, brightness))));
      cleanup();
      return s;
    });
    expect(new Set(sets).size).toBe(4);
  });

  test("every child of the svg is aria-hidden", () => {
    const svg = renderSvg(
      model("parallel", [bulb("b1", "lit", "bright", { kind: "unknown" })], "2 A", "static"),
    );
    expect(svg.children.length).toBeGreaterThan(0);
    for (const child of Array.from(svg.children)) {
      expect(child.getAttribute("aria-hidden")).toBe("true");
    }
  });

  test("the name changes in the same render as the state", () => {
    const { container, rerender } = render(<Circuit model={single("dark", "normal")} t={markerT} />);
    const svg = container.querySelector("svg") as SVGSVGElement;
    const before = svg.getAttribute("aria-label");
    rerender(<Circuit model={single("lit", "normal")} t={markerT} />);
    const after = svg.getAttribute("aria-label");
    expect(after).not.toBe(before);
    expect(after).toContain(markerT(KEYS.circuit.state.lit));
    expect(svg.querySelector(".hh-bulb")?.getAttribute("class")).toContain("hh-bulb--lit");
  });

  test("no style, transform, fill or stroke attribute anywhere", () => {
    const svg = renderSvg(
      model("parallel", [bulb("b1", "flicker", "normal", { kind: "unknown" })], "2 A", "static"),
    );
    for (const el of [svg, ...Array.from(svg.querySelectorAll("*"))]) {
      for (const name of ["style", "transform", "fill", "stroke"]) {
        expect(el.hasAttribute(name)).toBe(false);
      }
    }
  });

  test("the battery label is present", () => {
    const svg = renderSvg(single("dark", "normal"));
    expect(svg.textContent).toContain(markerT(KEYS.circuit.batteryIdeal));
  });

  test("the same arguments give the same innerHTML", () => {
    const m = single("lit", "bright");
    const a = renderSvg(m).innerHTML;
    cleanup();
    const b = renderSvg(m).innerHTML;
    expect(a).toBe(b);
  });

  test("the unknown bulb shows the marker text and no number", () => {
    const svg = renderSvg(single("dark", "normal"));
    cleanup();
    const unknown = renderSvg(model("single", [bulb("b1", "dark", "normal", { kind: "unknown" })], null, "static"));
    const label = bulbElement(unknown).querySelector(".hh-bulb__label");
    expect(label?.textContent).toBe(markerT(KEYS.circuit.unknownMarker));
    expect(label?.textContent).not.toMatch(/[0-9]/);
    expect(svg).toBeDefined();
  });

  test("Circuit renders with no engine in scope", () => {
    expect(() => renderSvg(single("dark", "normal"))).not.toThrow();
  });
});
