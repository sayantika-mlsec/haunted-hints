// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
afterEach(() => {
  cleanup();
});
const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
function control(labelKey: string): HTMLInputElement {
  const found = Array.from(document.querySelectorAll("label"))
    .filter((l) => l.textContent === text(labelKey))
    .map((l) => document.getElementById(l.htmlFor) as HTMLInputElement);
  expect(found).toHaveLength(1);
  return found[0];
}
const edit = (labelKey: string, value: string): void => {
  fireEvent.change(control(labelKey), { target: { value } });
};
const riskSlider = (): HTMLInputElement =>
  document.querySelector('.trade-risk-slider input[type="range"]') as HTMLInputElement;
const riskLabel = (): string => document.querySelector(".trade-risk-slider .trade-slider-value")?.textContent ?? "";
const notes = (): string[] =>
  Array.from(document.querySelectorAll(".trade-field-note")).map((n) => n.textContent ?? "");
const NOTE = "trade.risk.shares-box-note";

describe("Risk slider label", () => {
  it("shows a typed 55 as 55.00% while the handle stays at 3", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    edit("trade.field.risk-percent", "55");
    expect(riskLabel()).toBe("55.00%");
    expect(riskSlider().value).toBe("3");
  });
  it("keeps the clamped label when the typed text is invalid or empty", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    edit("trade.field.risk-percent", "abc");
    expect(riskLabel()).toBe("0.25%");
    edit("trade.field.risk-percent", "");
    expect(riskLabel()).toBe("0.25%");
  });
});

describe("Shares box note", () => {
  it("shows under the slider and under the Risk box when Shares is filled, and nowhere when blank", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    edit("trade.field.shares-override", "12");
    expect(notes()).toEqual([text(NOTE), text(NOTE)]);
    expect(document.querySelector(".trade-risk-slider .trade-field-note")).not.toBeNull();
    const riskRow = control("trade.field.risk-percent").closest(".trade-field");
    expect(riskRow?.querySelector(".trade-field-note")?.textContent).toBe(text(NOTE));
    edit("trade.field.shares-override", "");
    expect(notes()).toEqual([]);
  });
  it("has a Bengali text", () => {
    expect(translate(STATIC_CATALOGUES, NOTE, "bn")).not.toBe(text(NOTE));
  });
});

describe("Reserved error space", () => {
  it("is on the Risk number box row only", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const spaces = Array.from(document.querySelectorAll(".trade-field-error-space"));
    expect(spaces).toHaveLength(1);
    expect(spaces[0].closest(".trade-field")).toBe(control("trade.field.risk-percent").closest(".trade-field"));
    edit("trade.field.risk-percent", "");
    expect(document.querySelectorAll(".trade-field-error-space")).toHaveLength(0);
    expect(document.querySelectorAll(".trade-field-error")).toHaveLength(1);
  });
});
