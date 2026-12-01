// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import type { StepGivens } from "skeleton/react";
import { decimalsFor, makeUiEngine, toPractise } from "./fixtures/ui";

afterEach(cleanup);

// The fixture lesson starts on step s1. Its base givens are g1 (5.00 kg) and g2 (3).
const GIVENS: StepGivens = {
  byStep: {
    s1: [
      { id: "x1", labelKey: "fx.p1.g1.label", text: "7.50", unit: "kg", hidden: false },
      { id: "x2", labelKey: "fx.p1.g2.label", text: "Hidden", unit: "kg", hidden: true },
    ],
    s2: [{ id: "x3", labelKey: "fx.p1.g1.label", text: "9.00", unit: null, hidden: false }],
  },
  hiddenClass: "spot",
};

function view(stepGivens?: StepGivens): HTMLElement {
  const made = makeUiEngine();
  toPractise(made.engine);
  const { container } = render(
    <PractisePanel
      engine={made.engine}
      catalogues={made.catalogues}
      lesson={made.lesson}
      decimalsFor={decimalsFor}
      stepGivens={stepGivens}
    />,
  );
  return container;
}

// The generated ids differ between renders, so they are removed before the markup is compared.
function markup(container: HTMLElement): string {
  return container.innerHTML.replace(/(id|for|aria-labelledby)="[^"]*"/g, "");
}

function givenItems(container: HTMLElement): HTMLElement[] {
  const heading = Array.from(container.querySelectorAll("h3")).find((h) => h.nextElementSibling?.tagName === "UL" && h.className === "hh-subheading" && h.nextElementSibling.querySelector(".hh-given__label") !== null);
  return Array.from(heading?.nextElementSibling?.querySelectorAll("li") ?? []) as HTMLElement[];
}

describe("PractisePanel per-step givens option", () => {
  test("the markup is the same when the option is absent or has nothing for the step", () => {
    // Base givens only: g1 "5.00 kg" and g2 "3".
    const absent = view();
    const absentHtml = markup(absent);
    cleanup();
    expect(givenItems(view({ byStep: {} })).length).toBe(2);
    cleanup();
    expect(markup(view({ byStep: {} }))).toBe(absentHtml);
    cleanup();
    expect(givenItems(view()).length).toBe(2);
  });

  test("the givens of the current step show after the base givens", () => {
    const items = givenItems(view(GIVENS));
    expect(items.length).toBe(4);
    expect(items[2]!.textContent).toContain("7.50\u00a0kg");
    expect(items[2]!.querySelector(".hh-given__value")!.className).toBe("hh-given__value");
  });

  test("a hidden given shows its label with the hidden class and no unit", () => {
    const items = givenItems(view(GIVENS));
    const value = items[3]!.querySelector(".hh-given__value")!;
    expect(value.textContent).toBe("Hidden");
    expect(value.className).toBe("hh-given__value spot");
    expect(items[3]!.querySelector(".hh-given__unit")).toBeNull();
  });

  test("the givens of another step do not show", () => {
    expect(view(GIVENS).textContent).not.toContain("9.00");
  });
});
