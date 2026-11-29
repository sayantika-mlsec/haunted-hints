// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { riskSliderValue } from "../../apps/trade-checker/ui/sliders";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

// Task 11.4, Requirement 135.1 and 135.7 to 135.12: the Risk slider, the More inputs block, the two bottom buttons.

afterEach(() => {
  cleanup();
});

const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

function riskBox(): HTMLInputElement {
  const found = Array.from(document.querySelectorAll("label")).filter((l) => l.textContent === text("trade.field.risk-percent"));
  expect(found).toHaveLength(1);
  return document.getElementById(found[0].htmlFor) as HTMLInputElement;
}

function riskSlider(): HTMLInputElement {
  const found = document.querySelector<HTMLInputElement>(".trade-risk-slider input[type='range']");
  if (found === null) throw new Error("no risk slider");
  return found;
}

function moreButton(): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).filter((b) => b.textContent === text("trade.inputs.more"));
  expect(found).toHaveLength(1);
  return found[0];
}

describe("Risk slider value", () => {
  it("is the typed text held to 0.25 to 3", () => {
    // Typed 5 is above 3, so 3. Typed 0.1 is below 0.25, so 0.25. Typed 1.37 is inside, so 1.37.
    expect(riskSliderValue("5")).toBe(3);
    expect(riskSliderValue("0.1")).toBe(0.25);
    expect(riskSliderValue("1.37")).toBe(1.37);
    expect(riskSliderValue("abc")).toBe(0.25);
  });

  it("leaves the typed text in the box unchanged", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    fireEvent.change(riskBox(), { target: { value: "5" } });
    expect(riskBox().value).toBe("5");
    expect(Number(riskSlider().value)).toBe(3);
    fireEvent.change(riskBox(), { target: { value: "1.37" } });
    expect(riskBox().value).toBe("1.37");
  });

  it("has min 0.25, max 3 and step 0.25, and a move writes the same field as the Risk box", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const slider = riskSlider();
    expect([slider.min, slider.max, slider.step]).toEqual(["0.25", "3", "0.25"]);
    fireEvent.change(slider, { target: { value: "2" } });
    expect(riskBox().value).toBe("2");
    expect(document.querySelector(".trade-risk-slider .trade-slider-value")?.textContent).toBe("2.00%");
  });
});

describe("More inputs block", () => {
  it("is closed on load, aria-controls names its block, and the moved controls stay in the document", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const button = moreButton();
    expect(button.getAttribute("aria-expanded")).toBe("false");
    const block = document.getElementById(button.getAttribute("aria-controls") ?? "");
    expect(block).not.toBeNull();
    expect(block?.hidden).toBe(true);
    expect(block?.querySelector("fieldset.trade-form-more")).not.toBeNull();
    expect(block?.contains(riskBox())).toBe(true);
    expect(block?.querySelector(".trade-reset")).not.toBeNull();
    expect(block?.querySelector(".trade-example-label")).not.toBeNull();
    expect(block?.querySelectorAll(".trade-sliders input[type='range']")).toHaveLength(2);
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(block?.hidden).toBe(false);
  });

  it("keeps the button outside the disabled fieldset and disables every input in a lesson", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const startButton = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === text("trade.learn.start"));
    if (startButton === undefined) throw new Error("no start button");
    fireEvent.click(startButton);
    const button = moreButton();
    expect(button.matches(":disabled")).toBe(false);
    expect(button.closest("fieldset")).toBeNull();
    expect(riskSlider().matches(":disabled")).toBe(true);
    expect(riskBox().matches(":disabled")).toBe(true);
    for (const input of Array.from(document.querySelectorAll(".hh-shell__stage fieldset input"))) {
      expect(input.matches(":disabled")).toBe(true);
    }
  });
});

describe("Stage order", () => {
  it("ends with the More button, then Warning limits, then Assumptions", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const stage = document.querySelector(".hh-shell__stage") as HTMLElement;
    const visible = Array.from(stage.children).filter((c) => !c.classList.contains("trade-tab-off"));
    const classes = visible.map((c) => c.className.split(" ")[0]);
    expect(classes.slice(0, 2)).toEqual(["trade-form", "trade-details"]);
    expect(visible[1].classList.contains("trade-more")).toBe(true);
    const actions = visible[2];
    expect(actions.classList.contains("trade-stage-actions")).toBe(true);
    const labels = Array.from(actions.querySelectorAll(":scope > .trade-details > .trade-details-button")).map((b) => b.textContent);
    expect(labels).toHaveLength(2);
    expect(labels[0]).toContain("Warning limits (5)");
    expect(labels[1]).toContain("Assumptions (");
    expect(stage.lastElementChild === actions || stage.lastElementChild?.classList.contains("trade-tab-off")).toBe(true);
  });
});
