// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { createLessonEngine, displayNumber } from "skeleton";
import type { LessonConfig, LessonEngine } from "skeleton";
import { PractiseCircuit } from "../../apps/physics/src/practise/practise-circuit";
import { buildPractiseCircuitModel } from "../../apps/physics/src/practise/practise-circuit-model";
import { Circuit } from "../../apps/physics/src/circuit/circuit";
import { circuitAccessibleName } from "../../apps/physics/src/circuit/circuit-name";
import type { Arrangement, BulbModel, BulbState, Brightness, CircuitModel } from "../../apps/physics/src/circuit/types";
import { KEYS } from "../../apps/physics/src/keys";
import { makeFixtureCircuitCase, markerT } from "../fixtures/physics";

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
  return { arrangement, bulbs, ammeterText, batteryLabel: null, replayToken };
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

// ---------------------------------------------------------------------------
// PractiseCircuit with a real engine
// ---------------------------------------------------------------------------

const OMEGA = "\u03A9";
const fixture = makeFixtureCircuitCase();

/** A lesson with only the named Problem first, at the given budget. */
function lessonFor(problemId: string, budget: number): LessonConfig {
  const problem = fixture.lesson.problems.find((p) => p.id === problemId);
  if (problem === undefined) throw new Error(`no fixture problem ${problemId}`);
  return { ...fixture.lesson, problems: [{ ...problem, budget }] };
}

interface Rig {
  engine: LessonEngine;
  lesson: LessonConfig;
  container: HTMLElement;
}

function mount(problemId: string, budget: number, toPractise = true): Rig {
  const lesson = lessonFor(problemId, budget);
  const created = createLessonEngine(lesson, fixture.catalogues, "en");
  if (!created.ok) throw new Error(`engine failed: ${created.code}`);
  const engine = created.engine;
  if (toPractise) {
    engine.nextPhase();
    engine.nextPhase();
    engine.nextPhase();
  }
  const { container } = render(
    <PractiseCircuit
      engine={engine}
      catalogues={fixture.catalogues}
      lesson={lesson}
      table={fixture.table}
      decimalsFor={fixture.decimalsFor}
    />,
  );
  return { engine, lesson, container };
}

function run(fn: () => void): void {
  act(fn);
}

function svgOf(rig: Rig): SVGSVGElement {
  const svg = rig.container.querySelector("svg");
  if (svg === null) throw new Error("circuit is not in the document");
  return svg;
}

function bulbOf(rig: Rig): Element {
  return bulbElement(svgOf(rig));
}

function bulbClass(rig: Rig): string {
  return bulbOf(rig).getAttribute("class") ?? "";
}

/** The accessible name must equal the name of the model built from the same State. */
function expectNameMatchesState(rig: Rig): void {
  const model = buildPractiseCircuitModel({
    state: rig.engine.getState(),
    lesson: rig.lesson,
    table: fixture.table,
    decimalsFor: fixture.decimalsFor,
  });
  if (model === null) throw new Error("no model in practise");
  expect(svgOf(rig).getAttribute("aria-label")).toBe(circuitAccessibleName(model, markerT));
}

function wrongTry(rig: Rig): void {
  run(() => rig.engine.submit("1000", OMEGA));
}

describe("PractiseCircuit", () => {
  test("renders nothing outside practise", () => {
    const rig = mount("fx-single", 3, false);
    expect(rig.container.innerHTML).toBe("");
    run(() => rig.engine.nextPhase());
    expect(rig.container.innerHTML).toBe("");
    run(() => rig.engine.nextPhase());
    expect(rig.container.innerHTML).toBe("");
    run(() => rig.engine.nextPhase());
    expect(rig.container.querySelector("svg")).not.toBeNull();
  });

  test("pending is dark, wrong is flicker, correct is lit, each with its own name", () => {
    const rig = mount("fx-series", 5);
    expect(bulbClass(rig)).toBe("hh-bulb hh-bulb--dark");
    expectNameMatchesState(rig);
    const pendingName = svgOf(rig).getAttribute("aria-label");
    wrongTry(rig);
    expect(bulbClass(rig)).toBe("hh-bulb hh-bulb--flicker");
    expectNameMatchesState(rig);
    const wrongName = svgOf(rig).getAttribute("aria-label");
    run(() => rig.engine.submit("10", OMEGA));
    expect(bulbClass(rig)).toBe("hh-bulb hh-bulb--lit");
    expectNameMatchesState(rig);
    const correctName = svgOf(rig).getAttribute("aria-label");
    expect(new Set([pendingName, wrongName, correctName]).size).toBe(3);
  });

  test("a revealed Step is dark after the ladder end and after the budget end", () => {
    // Ladder end: budget 5, four wrong tries (three hints, then the reveal) leave one try.
    const ladder = mount("fx-series", 5);
    for (let i = 0; i < 4; i++) wrongTry(ladder);
    expect(ladder.engine.getState().answerState).toBe("revealed");
    expect(ladder.engine.getState().budgetRemaining).toBe(1);
    expect(bulbClass(ladder)).toBe("hh-bulb hh-bulb--dark");
    expectNameMatchesState(ladder);
    cleanup();
    // Budget end: budget 3, three wrong tries.
    const budget = mount("fx-single", 3);
    for (let i = 0; i < 3; i++) wrongTry(budget);
    expect(budget.engine.getState().budgetRemaining).toBe(0);
    expect(budget.engine.getState().answerState).toBe("revealed");
    expect(bulbClass(budget)).toBe("hh-bulb hh-bulb--dark");
    expectNameMatchesState(budget);
  });

  test("a new Step starts dark and a correct answer gives lit", () => {
    const rig = mount("fx-series", 5);
    run(() => rig.engine.submit("10", OMEGA));
    expect(bulbClass(rig)).toBe("hh-bulb hh-bulb--lit");
    run(() => rig.engine.advance());
    expect(rig.engine.getState().stepIndex).toBe(1);
    expect(bulbClass(rig)).toBe("hh-bulb hh-bulb--dark");
    run(() => rig.engine.submit("0.6", "A"));
    expect(bulbClass(rig)).toBe("hh-bulb hh-bulb--lit");
  });

  test("a rejected input keeps dark in pending and flicker in wrong, on the same node", () => {
    const rig = mount("fx-series", 5);
    const first = bulbOf(rig);
    run(() => rig.engine.submit("", OMEGA));
    expect(bulbOf(rig)).toBe(first);
    expect(bulbClass(rig)).toBe("hh-bulb hh-bulb--dark");
    wrongTry(rig);
    const afterWrong = bulbOf(rig);
    run(() => rig.engine.submit("abc", OMEGA));
    expect(bulbOf(rig)).toBe(afterWrong);
    expect(bulbClass(rig)).toBe("hh-bulb hh-bulb--flicker");
  });

  test("each wrong try replaces the bulb node, two in a row", () => {
    const rig = mount("fx-series", 5);
    const n0 = bulbOf(rig);
    wrongTry(rig);
    const n1 = bulbOf(rig);
    expect(n1).not.toBe(n0);
    wrongTry(rig);
    const n2 = bulbOf(rig);
    expect(n2).not.toBe(n1);
  });

  test("a language switch keeps the same node and changes the name", () => {
    const rig = mount("fx-series", 5);
    wrongTry(rig);
    const node = bulbOf(rig);
    const before = svgOf(rig).getAttribute("aria-label");
    run(() => rig.engine.setLanguage("bn"));
    expect(bulbOf(rig)).toBe(node);
    expect(bulbClass(rig)).toBe("hh-bulb hh-bulb--flicker");
    expect(svgOf(rig).getAttribute("aria-label")).not.toBe(before);
  });

  // Hand-worked: fx-series has 4 and 6 with 0 decimals, so "4 Ω" and "6 Ω".
  // fx-parallel has 60 with 1 decimal ("60.0 W") and 3 with 0 decimals ("3 Ω").
  test("given bulb labels are displayNumber(value, decimals) plus the unit", () => {
    for (const problemId of ["fx-series", "fx-parallel"]) {
      const rig = mount(problemId, 5);
      const problem = rig.lesson.problems[0];
      const entry = fixture.table[problemId];
      const labels = Array.from(svgOf(rig).querySelectorAll(".hh-bulb__label")).map((l) => l.textContent);
      const expected = entry.bulbs.map((b) => {
        if (b.kind !== "given") throw new Error("fixture bulb is not given");
        const given = problem.givens.find((g) => g.id === b.givenId);
        if (given === undefined) throw new Error("no given");
        return `${displayNumber(given.value, fixture.decimalsFor(given.id))} ${given.unit}`;
      });
      expect(labels).toEqual(expected);
      cleanup();
    }
    const rig = mount("fx-parallel", 5);
    const labels = Array.from(svgOf(rig).querySelectorAll(".hh-bulb__label")).map((l) => l.textContent);
    expect(labels).toEqual(["60.0 W", `3 ${OMEGA}`]);
  });

  test("the circuit stays in the document through every state of practise", () => {
    const rig = mount("fx-series", 5);
    expect(rig.container.querySelector("svg")).not.toBeNull();
    const steps: (() => void)[] = [
      () => rig.engine.submit("", OMEGA),
      () => rig.engine.submit("1000", OMEGA),
      () => rig.engine.setLanguage("bn"),
      () => rig.engine.submit("10", OMEGA),
      () => rig.engine.advance(),
      () => rig.engine.submit("0.6", "A"),
    ];
    for (const step of steps) {
      run(step);
      expect(rig.engine.getState().phase).toBe("practise");
      expect(rig.container.querySelectorAll("svg")).toHaveLength(1);
    }
  });

  test("no svg or role img element has an aria-live ancestor", () => {
    const rig = mount("fx-series", 5);
    const check = (): void => {
      for (const el of Array.from(rig.container.querySelectorAll('svg, [role="img"]'))) {
        expect(el.closest("[aria-live]")).toBeNull();
      }
    };
    check();
    wrongTry(rig);
    check();
    run(() => rig.engine.submit("10", OMEGA));
    check();
  });

  // Hand-worked: while pending in fx-series, the text is the battery label, the given
  // labels "4 Ω" and "6 Ω" and keys with no digits. The answers are 10 Ω and 0.6 A.
  test("while pending, the only numbers are given labels and no Step answer appears", () => {
    const rig = mount("fx-series", 5);
    const svg = svgOf(rig);
    const labels = Array.from(svg.querySelectorAll(".hh-bulb__label")).map((l) => l.textContent ?? "");
    // The battery label is the Given_Value fx-series-v mapped to the first Step: 12 V.
    const batteryGiven = rig.lesson.problems[0].givens.find((g) => g.id === "fx-series-v");
    if (batteryGiven === undefined) throw new Error("no fx-series-v given");
    const expectedBattery = `${displayNumber(batteryGiven.value, 0)} ${String(batteryGiven.unit)}`;
    const battery = svg.querySelector(".hh-circuit__battery-voltage");
    expect(battery?.textContent).toBe(expectedBattery);
    let text = (svg.textContent ?? "").replace(battery?.textContent ?? "", "");
    for (const label of labels) text = text.replace(label, "");
    expect(text).not.toMatch(/[0-9]/);
    const name = (svg.getAttribute("aria-label") ?? "").replace(labels[0], "").replace(labels[1], "");
    expect(name).not.toMatch(/[0-9]/);
    const all = (svg.textContent ?? "") + (svg.getAttribute("aria-label") ?? "");
    for (const step of rig.lesson.problems[0].steps) {
      const pair = `${displayNumber(step.answer.value, 1)} ${step.answer.unit}`;
      expect(all).not.toContain(pair);
      expect(all).not.toContain(`${displayNumber(step.answer.value, 0)} ${step.answer.unit}`);
    }
  });
});

// Feature: physics-app, Property 14: The bulb node is replaced exactly when the Budget_Remaining changes
// Validates: Requirements 7.6, 7.16
describe("PractiseCircuit bulb node replacement", () => {
  const COMMANDS = ["correct", "wrong", "rejected", "language"] as const;

  // Hand-worked: 4 commands, length 3, so 4^3 = 64 sequences. Each is run from a fresh
  // engine in the first Step of fx-series (answer 10 Ω, budget 5, so no sequence ends it
  // by budget). Each of the 3 commands is checked, so 64 x 3 = 192 checks.
  test(
    "Feature: physics-app, Property 14: The bulb node is replaced exactly when the Budget_Remaining changes",
    { timeout: 120_000 },
    () => {
      let checked = 0;
      let replaced = 0;
      let kept = 0;
      for (let code = 0; code < 64; code++) {
        const sequence = [code >> 4, (code >> 2) & 3, code & 3].map((i) => COMMANDS[i]);
        const rig = mount("fx-series", 5);
        let language: "en" | "bn" = "en";
        for (const command of sequence) {
          const nodeBefore = bulbOf(rig);
          const budgetBefore = rig.engine.getState().budgetRemaining;
          run(() => {
            if (command === "correct") rig.engine.submit("10", OMEGA);
            else if (command === "wrong") rig.engine.submit("1000", OMEGA);
            else if (command === "rejected") rig.engine.submit("", OMEGA);
            else {
              language = language === "en" ? "bn" : "en";
              rig.engine.setLanguage(language);
            }
          });
          const budgetChanged = rig.engine.getState().budgetRemaining !== budgetBefore;
          expect(bulbOf(rig) !== nodeBefore).toBe(budgetChanged);
          if (budgetChanged) replaced++;
          else kept++;
          checked++;
        }
        cleanup();
      }
      expect(checked).toBeGreaterThan(0);
      expect(checked).toBe(192);
      expect(replaced).toBeGreaterThan(0);
      expect(kept).toBeGreaterThan(0);
    },
  );
});
