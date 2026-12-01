// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import type { CurrencyFirst } from "skeleton/react";
import { decimalsFor, makeUiEngine, toPractise } from "./fixtures/ui";

afterEach(cleanup);

// Fixture: step s1 answers 7777.25 kg, step s2 answers 12 with no unit, step s3 answers 40 kg.
// The unit "kg" plays the part of the currency symbol. Given g1 is 5.00 kg, given g2 is 3 with no unit.
const OPTION: CurrencyFirst = { symbol: "kg" };

function view(currencyFirst?: CurrencyFirst) {
  const made = makeUiEngine();
  toPractise(made.engine);
  const result = render(
    <PractisePanel
      engine={made.engine}
      catalogues={made.catalogues}
      lesson={made.lesson}
      decimalsFor={decimalsFor}
      currencyFirst={currencyFirst}
    />,
  );
  return { ...made, ...result };
}

function unitSelect(container: HTMLElement): HTMLSelectElement | null {
  return container.querySelector("select.hh-select");
}

function submit(container: HTMLElement, value: string): void {
  const input = container.querySelector("input.hh-input") as HTMLInputElement;
  fireEvent.change(input, { target: { value } });
  fireEvent.submit(input.closest("form") as HTMLFormElement);
}

describe("PractisePanel currency-first option", () => {
  test("with the option absent a given shows number, no-break space, unit, and the unit box starts empty", () => {
    const { container } = view();
    const first = container.querySelector(".hh-given__value")!.parentElement!;
    expect(first.textContent?.endsWith("5.00\u00a0kg")).toBe(true);
    expect(unitSelect(container)!.value).toBe("");
  });

  test("with the option on, the symbol comes before the number with no gap", () => {
    const { container } = view(OPTION);
    const first = container.querySelector(".hh-given__value")!.parentElement!;
    expect(first.textContent?.endsWith("kg5.00")).toBe(true);
    expect(first.textContent).not.toContain("\u00a0");
  });

  test("the unit box starts on the symbol and returns to it after a wrong try", () => {
    const { container } = view(OPTION);
    expect(unitSelect(container)!.value).toBe("kg");
    fireEvent.change(unitSelect(container)!, { target: { value: "" } });
    act(() => {
      submit(container, "1");
    });
    expect(unitSelect(container)!.value).toBe("kg");
  });

  test("a step with no answer unit shows no unit box and submits a null unit", () => {
    const { container } = view(OPTION);
    submit(container, "7777.25");
    fireEvent.click(screen.getByRole("button", { name: /^Next|Continue|Advance/i }));
    expect(unitSelect(container)).toBeNull();
    submit(container, "12");
    expect(container.querySelector(".hh-result__correct")).not.toBeNull();
  });
});
