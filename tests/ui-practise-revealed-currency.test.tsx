// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import type { CurrencyFirst } from "skeleton/react";
import { decimalsFor, makeUiEngine, toPractise } from "./fixtures/ui";

afterEach(cleanup);

// Fixture: step s1 answers 7777.25 kg, s2 answers 12 with no unit, s3 answers 40 kg.
// The unit "kg" plays the part of the currency symbol.
// Budget 1: one wrong try uses up the budget, so s1, s2 and s3 all show in the one worked list.
const OPTION: CurrencyFirst = { symbol: "kg" };

function revealed(currencyFirst?: CurrencyFirst): HTMLElement {
  const made = makeUiEngine({ budget: 1 });
  toPractise(made.engine);
  const { container } = render(
    <PractisePanel
      engine={made.engine}
      catalogues={made.catalogues}
      lesson={made.lesson}
      decimalsFor={decimalsFor}
      currencyFirst={currencyFirst}
    />,
  );
  const input = container.querySelector("input.hh-input") as HTMLInputElement;
  const select = container.querySelector("select.hh-select") as HTMLSelectElement | null;
  act(() => {
    if (select !== null) fireEvent.change(select, { target: { value: "kg" } });
    fireEvent.change(input, { target: { value: "1" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);
  });
  return container;
}

function answers(container: HTMLElement, scope: string): string[] {
  return Array.from(container.querySelectorAll(`${scope} .hh-revealed__answer`)).map((n) => n.textContent ?? "");
}

describe("step-solved box with the currency-first option", () => {
  test("the current step shows the symbol first, with no gap and no unit after", () => {
    const container = revealed(OPTION);
    // s1, the step that was current, is the first box of the worked list.
    expect(answers(container, ".hh-worked")[0]).toBe("The answer is kg7777.25");
  });
  test("worked steps show the symbol first, and a step with no unit shows none", () => {
    const container = revealed(OPTION);
    const worked = answers(container, ".hh-worked");
    expect(worked).toHaveLength(3);
    expect(worked[1]!.endsWith(" 12")).toBe(true);
    expect(worked[2]!.endsWith(" kg40")).toBe(true);
  });
  test("without the option the markup keeps the number, then the unit", () => {
    const container = revealed();
    expect(answers(container, ".hh-worked")[0]!.endsWith(" 7777.25 kg")).toBe(true);
    expect(container.querySelector(".hh-revealed__answer-unit")).not.toBeNull();
  });
});
