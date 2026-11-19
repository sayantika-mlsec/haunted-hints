// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { sharedCatalogues, translate } from "skeleton";
import type { Language } from "skeleton";
import { KEYS } from "../../apps/physics/src/keys";
import type { PhysicsContent } from "../../apps/physics/src/content-types";
import type { ExploreData } from "../../apps/physics/src/explore/types";
import { makeFixtureContent } from "../fixtures/physics";
import { renderPhysicsApp } from "../helpers/physics-app";
import { Circuit } from "../../apps/physics/src/circuit/circuit";
import type { CircuitModel } from "../../apps/physics/src/circuit/types";
import { markerT } from "../fixtures/physics";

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