// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { sharedCatalogues, translate } from "skeleton";
import type { Language } from "skeleton";
import { KEYS } from "../../apps/physics/src/keys";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { ASSUMPTION_KEYS } from "../../apps/physics/problems/keys";
import type { PhysicsContent } from "../../apps/physics/src/content-types";
import type { ExploreData } from "../../apps/physics/src/explore/types";
import { makeFixtureContent } from "../fixtures/physics";
import { renderPhysicsApp } from "../helpers/physics-app";
import { Circuit } from "../../apps/physics/src/circuit/circuit";
import type { CircuitModel } from "../../apps/physics/src/circuit/types";
import { circuitAccessibleName } from "../../apps/physics/src/circuit/circuit-name";
import { AMMETER_SYMBOL } from "../../apps/physics/src/circuit/symbols";
import { markerT } from "../fixtures/physics";
import { computeExplore } from "../../apps/physics/src/explore/compute";
import { exploreCircuitModel } from "../../apps/physics/src/explore/circuits";

afterEach(() => {
  cleanup();
  document.title = "";
});

function shared(key: string, language: Language): string {
  return translate(sharedCatalogues, key, language);
}

function clickNamed(name: string): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

function switchTo(language: Language): void {
  const button = document.querySelector(`.hh-language button[lang="${language}"]`);
  if (button === null) throw new Error("no language button");
  fireEvent.click(button);
}

function expectPumpkinTitle(expectedText: string): void {
  const first = screen.getAllByRole("heading")[0];
  expect(first.tagName).toBe("H1");
  expect(first.classList.contains("hh-pumpkin")).toBe(true);
  expect(first.textContent).toBe(expectedText);
}

function checkEachPhase(content: PhysicsContent, language: Language): void {
  const expected = translate(content.catalogues, KEYS.app.title, language);
  const data = content.lessons.l1.predict.data as ExploreData;
  const next = shared("ui.phase.next", language);
  expectPumpkinTitle(expected); // predict
  fireEvent.click(screen.getAllByRole("radio")[0]);
  clickNamed(next);
  expectPumpkinTitle(expected); // observe
  clickNamed(translate(content.catalogues, data.actionKey, language));
  clickNamed(next);
  expectPumpkinTitle(expected); // explain
  clickNamed(shared("ui.phase.start-practise", language));
  expectPumpkinTitle(expected); // practise
}

describe("Title class [fixture]", () => {
  for (const language of ["en", "bn"] as const) {
    it(`first heading is the hh-pumpkin h1 in every Phase of Lesson_1 in ${language}`, () => {
      const content = makeFixtureContent();
      renderPhysicsApp({ content, startHash: "", strict: false });
      if (language === "bn") switchTo("bn");
      checkEachPhase(content, language);
    });
  }
});

describe("Battery marks [fixture]", () => {
  it("draws a two-stroke plus and a one-stroke minus as shapes, with no text", () => {
    const model: CircuitModel = {
      arrangement: "single",
      bulbs: [{ id: "b1", state: "lit", brightness: "normal", label: { kind: "text", text: "6 \u03A9" } }],
      ammeterText: null,
      batteryLabel: null,
      replayToken: "static",
    };
    const { container } = render(<Circuit model={model} t={markerT} />);
    const battery = container.querySelectorAll(".hh-circuit__battery");
    expect(battery).toHaveLength(1);
    const plus = battery[0].querySelectorAll(".hh-circuit__battery-plus");
    const minus = battery[0].querySelectorAll(".hh-circuit__battery-minus");
    expect(plus).toHaveLength(1);
    expect(minus).toHaveLength(1);
    const plusStrokes = plus[0].querySelectorAll("line").length;
    const minusStrokes = minus[0].tagName === "line" ? 1 : minus[0].querySelectorAll("line").length;
    expect(plusStrokes).toBe(2);
    expect(minusStrokes).toBe(1);
    expect(plusStrokes).toBeGreaterThan(minusStrokes);
    expect(plus[0].textContent).toBe("");
    expect(minus[0].textContent).toBe("");
  });
});

describe("Ammeter circle [fixture]", () => {
  const withReading: CircuitModel = {
    arrangement: "single",
    bulbs: [{ id: "b1", state: "lit", brightness: "normal", label: { kind: "text", text: "3 \u03A9" } }],
    ammeterText: "2.0 A",
    batteryLabel: null,
    replayToken: "static",
  };
  const without: CircuitModel = { ...withReading, ammeterText: null };

  it("draws one circle with the letter A and the exact reading", () => {
    const { container } = render(<Circuit model={withReading} t={markerT} />);
    const group = container.querySelectorAll(".hh-circuit__ammeter");
    expect(group).toHaveLength(1);
    expect(group[0].querySelectorAll("circle")).toHaveLength(1);
    expect(group[0].querySelector(".hh-circuit__ammeter-symbol")?.textContent).toBe(AMMETER_SYMBOL);
    expect(group[0].querySelector(".hh-circuit__ammeter-text")?.textContent).toBe(withReading.ammeterText);
  });

  it("draws no ammeter element without a reading", () => {
    const { container } = render(<Circuit model={without} t={markerT} />);
    expect(container.querySelector(".hh-circuit__ammeter")).toBeNull();
  });

  it("keeps the accessible name built from the model, with the symbol drawn", () => {
    const { container } = render(<Circuit model={withReading} t={markerT} />);
    expect(container.querySelector("svg")?.getAttribute("aria-label")).toBe(
      circuitAccessibleName(withReading, markerT),
    );
  });
});

describe("Bulb looks [fixture]", () => {
  function childClasses(state: "dark" | "flicker" | "lit", brightness: "normal" | "bright"): string[] {
    const model: CircuitModel = {
      arrangement: "single",
      bulbs: [{ id: "b1", state, brightness, label: { kind: "text", text: "6 \u03A9" } }],
      ammeterText: null,
      batteryLabel: null,
      replayToken: "static",
    };
    const { container, unmount } = render(<Circuit model={model} t={markerT} />);
    const bulb = container.querySelector(".hh-bulb");
    const classes = Array.from(bulb?.children ?? []).map((c) => c.getAttribute("class") ?? "");
    unmount();
    return classes;
  }

  it("the four child-class sets differ pairwise; lit has a glow and dark has none", () => {
    const dark = childClasses("dark", "normal");
    const flicker = childClasses("flicker", "normal");
    const lit = childClasses("lit", "normal");
    const bright = childClasses("lit", "bright");
    const keys = [dark, flicker, lit, bright].map((c) => [...c].sort().join("|"));
    expect(new Set(keys).size).toBe(4);
    expect(lit).toContain("hh-bulb__glow");
    expect(bright).toContain("hh-bulb__glow");
    expect(dark).not.toContain("hh-bulb__glow");
  });
});

describe("Bright glow is larger and stronger [fixture]", () => {
  function glowRadius(brightness: "normal" | "bright"): number {
    const model: CircuitModel = {
      arrangement: "single",
      bulbs: [{ id: "b1", state: "lit", brightness, label: { kind: "text", text: "6 \u03A9" } }],
      ammeterText: null,
      batteryLabel: null,
      replayToken: "static",
    };
    const { container, unmount } = render(<Circuit model={model} t={markerT} />);
    const r = Number(container.querySelector(".hh-bulb__glow")?.getAttribute("r"));
    unmount();
    return r;
  }

  it("draws a larger glow circle for a bright bulb", () => {
    // Requirement 101.3: lit glow radius 46, bright glow radius 56 (glass radius 30).
    expect(glowRadius("normal")).toBe(46);
    expect(glowRadius("bright")).toBe(56);
    expect(glowRadius("bright")).toBeGreaterThan(glowRadius("normal"));
  });
});

describe("Assumption note [fixture]", () => {
  const HIDING_CLASS = /hidden|invisible|hh-sr-only|visually-hidden/;

  function expectNoteVisible(content: PhysicsContent): void {
    for (const key of [ASSUMPTION_KEYS.idealBattery, ASSUMPTION_KEYS.constantResistance]) {
      const text = translate(content.catalogues, key, "en");
      const found = screen.getAllByText(text);
      expect(found.length).toBeGreaterThan(0);
      for (let node: Element | null = found[0]; node !== null; node = node.parentElement) {
        expect(node.getAttribute("class") ?? "").not.toMatch(HIDING_CLASS);
        expect(node.hasAttribute("hidden")).toBe(false);
      }
    }
    const wrapper = document.querySelector(".hh-physics-explore");
    expect(wrapper?.querySelectorAll(".hh-screen")).toHaveLength(1);
  }

  for (const [startHash, slot] of [["", "l1"], ["#lesson-2", "l2"]] as const) {
    it(`shows both assumption texts in predict and observe of ${slot}, with one screen in the explore wrapper`, () => {
      const content = PHYSICS_CONTENT;
      const data = content.lessons[slot].predict.data as ExploreData;
      renderPhysicsApp({ content, startHash, strict: false });
      expectNoteVisible(content); // predict
      fireEvent.click(screen.getAllByRole("radio")[0]);
      clickNamed(shared("ui.phase.next", "en"));
      expectNoteVisible(content); // observe
      clickNamed(translate(content.catalogues, data.actionKey, "en"));
      clickNamed(shared("ui.phase.next", "en"));
      expect(document.querySelector(".hh-physics-explore .hh-screen")).toBeNull(); // explain
    });
  }
});

describe("Battery voltage label [fixture]", () => {
  const base: CircuitModel = {
    arrangement: "single",
    bulbs: [{ id: "b1", state: "lit", brightness: "normal", label: { kind: "text", text: "3 \u03A9" } }],
    ammeterText: null,
    batteryLabel: "6 V",
    replayToken: "static",
  };

  it("draws the ready text in text.hh-circuit__battery-voltage and nothing when null", () => {
    const { container, unmount } = render(<Circuit model={base} t={markerT} />);
    const label = container.querySelectorAll("text.hh-circuit__battery-voltage");
    expect(label).toHaveLength(1);
    expect(label[0].textContent).toBe("6 V");
    unmount();
    const none = render(<Circuit model={{ ...base, batteryLabel: null }} t={markerT} />);
    expect(none.container.querySelector(".hh-circuit__battery-voltage")).toBeNull();
  });

  it("does not change the accessible name", () => {
    const { container } = render(<Circuit model={base} t={markerT} />);
    const name = circuitAccessibleName(base, markerT);
    expect(container.querySelector("svg")?.getAttribute("aria-label")).toBe(name);
    expect(name).toBe(circuitAccessibleName({ ...base, batteryLabel: null }, markerT));
  });
});

describe("Battery voltage label [content]", () => {
  const expected = { l1: ["3 V", "6 V"], l2: ["6 V", "6 V"] } as const;

  for (const slot of ["l1", "l2"] as const) {
    it(`${slot} explore circuits show ${expected[slot].join(" then ")}`, () => {
      const data = PHYSICS_CONTENT.lessons[slot].predict.data as ExploreData;
      const values = computeExplore(slot, data);
      const labels = (["before", "after"] as const).map(
        (side) => exploreCircuitModel({ data, values, side, decimalsFor: PHYSICS_CONTENT.decimalsFor }).batteryLabel,
      );
      expect(labels).toEqual([...expected[slot]]);
      const pairs = labels.map((label) => (label ?? "").split(" "));
      for (const problem of PHYSICS_CONTENT.lessons[slot].problems) {
        for (const step of problem.steps) {
          for (const [value, unit] of pairs) {
            expect(step.answer.value === Number(value) && step.answer.unit === unit).toBe(false);
          }
        }
      }
    });
  }
});
