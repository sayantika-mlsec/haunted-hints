// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { NumberField } from "../../apps/trade-checker/ui/fields";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 135.5 and 135.6: the currency symbol sits inside the price box, aria-hidden,
// and changes no typed text, parsed value or accessible name.
// Hand-worked: a 360px Card of about 320px wide leaves 320 - 130 = 190px for the label.

afterEach(() => {
  cleanup();
});

const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const PRICE_LABELS = ["trade.field.account", "trade.field.buy-price", "trade.field.stop", "trade.field.target"];

function inputFor(key: string): HTMLInputElement {
  const label = Array.from(document.querySelectorAll("label")).find((l) => l.textContent === text(key));
  if (label === undefined) throw new Error("no label " + key);
  return document.getElementById(label.htmlFor) as HTMLInputElement;
}

describe("price rows with the currency symbol", () => {
  it("shows an aria-hidden symbol before each price input, inside span.trade-field-box", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    for (const key of PRICE_LABELS) {
      const input = inputFor(key);
      const box = input.parentElement as HTMLElement;
      expect(box.tagName).toBe("SPAN");
      expect(box.classList.contains("trade-field-box")).toBe(true);
      const symbol = box.querySelector(".trade-field-symbol") as HTMLElement;
      expect(symbol.getAttribute("aria-hidden")).toBe("true");
      // The starting example is an India profile.
      expect(symbol.textContent).toBe(text("trade.currency.inr"));
      expect(symbol.nextElementSibling).toBe(input);
    }
  });

  it("gives the shares and risk boxes no symbol", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    expect(inputFor("trade.field.shares-override").closest(".trade-field-box")).toBeNull();
    expect(inputFor("trade.field.risk-percent").closest(".trade-field-box")).toBeNull();
  });

  it("keeps the input element, type, inputMode, typed text and accessible name", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const input = inputFor("trade.field.buy-price");
    expect(input.tagName).toBe("INPUT");
    expect(input.type).toBe("text");
    expect(input.getAttribute("inputmode")).toBe("decimal");
    fireEvent.change(input, { target: { value: "123.5" } });
    expect(inputFor("trade.field.buy-price").value).toBe("123.5");
    // The accessible name comes from the label only, never from the symbol.
    const label = document.querySelector(`label[for="${input.id}"]`);
    expect(label?.textContent).toBe(text("trade.field.buy-price"));
  });

  it("passes the typed text to onChange unchanged and labels the input without the symbol", () => {
    const onChange = vi.fn();
    const { container } = render(<NumberField label="Price" value="10" error={null} onChange={onChange} symbol="₹" />);
    const input = container.querySelector("input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "১২.৫" } });
    expect(onChange).toHaveBeenCalledWith("১২.৫");
    expect(input.value).toBe("10");
    expect(container.querySelector("label")?.textContent).toBe("Price");
    expect(container.querySelector(".trade-field-symbol")?.textContent).toBe("₹");
  });

  it("renders no box and no symbol when no symbol is given", () => {
    const { container } = render(<NumberField label="Price" value="10" error={null} onChange={vi.fn()} />);
    expect(container.querySelector(".trade-field-box")).toBeNull();
    expect(container.querySelector(".trade-field-symbol")).toBeNull();
  });
});

describe("price box CSS (Requirement 135.5)", () => {
  const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
  const box = new Map<string, string>();
  for (const block of cssBlocks(css)) {
    if (block.selector === ".trade-field-box") for (const [p, v] of declarationsOf(block.body)) box.set(p, v);
  }

  it("sizes and styles the box like the mockup", () => {
    expect(box.get("width")).toBe("130px");
    expect(box.get("min-height")).toBe("44px");
    expect(box.get("padding")).toBe("0 12px");
    expect(box.get("border-radius")).toBe("0.625rem");
    expect(box.get("border")).toBe("var(--hh-border-thin) solid var(--hh-color-control-border)");
    expect(box.get("background")).toBe("var(--hh-color-field)");
    expect(box.get("text-align")).toBe("right");
    expect(box.get("font-weight")).toBe("600");
    expect(box.get("font-size")).toBe("1rem");
    expect(box.get("font-variant-numeric")).toBe("tabular-nums");
  });

  it("uses no order and no -reverse", () => {
    expect(css).not.toMatch(/(^|[\s;{])order\s*:/);
    expect(css).not.toMatch(/-reverse/);
  });
});
