// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { setMarket } from "../helpers/set-market";

afterEach(() => {
  cleanup();
  currentLanguage = "en";
});

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);

function renderApp(): void {
  render(<TradeApp applyTitle={vi.fn()} />);
}

function control(label: string): HTMLInputElement {
  const found = Array.from(document.querySelectorAll("label"))
    .filter((l) => l.textContent === label)
    .map((l) => document.getElementById(l.htmlFor) as HTMLInputElement);
  expect(found).toHaveLength(1);
  return found[0];
}

let currentLanguage: Language = "en";

function edit(labelKey: string, value: string): void {
  fireEvent.change(control(text(labelKey, currentLanguage)), { target: { value } });
}

function languageButton(language: Language): HTMLElement {
  const button = document.querySelector<HTMLElement>(`.hh-language button[lang="${language}"]`);
  if (button === null) throw new Error("no language button");
  return button;
}

const labelShown = (language: Language = "en"): boolean =>
  (document.body.textContent ?? "").includes(text("trade.example.label", language));

const inputValues = (): string[] =>
  Array.from(document.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select")).map((e) => e.value);

describe("Starting example label and reset", () => {
  it("shows the label on load", () => {
    renderApp();
    expect(labelShown()).toBe(true);
  });

  it("removes the label after one input change and keeps the typed value", () => {
    renderApp();
    edit("trade.field.stop", "95");
    expect(labelShown()).toBe(false);
    expect(control(text("trade.field.stop")).value).toBe("95");
  });

  it("removes the label after a market change", () => {
    renderApp();
    setMarket("us-stock-etf", currentLanguage);
    expect(labelShown()).toBe(false);
  });

  it("keeps the label after a language change", () => {
    renderApp();
    fireEvent.click(languageButton("bn"));
    expect(labelShown("bn")).toBe(true);
    fireEvent.click(languageButton("en"));
    expect(labelShown()).toBe(true);
  });

  it("shows the label again after reset", () => {
    renderApp();
    edit("trade.field.stop", "95");
    expect(labelShown()).toBe(false);
    fireEvent.click(resetButton());
    expect(labelShown()).toBe(true);
  });

  it("restores every input on reset and keeps the language", () => {
    renderApp();
    const start = inputValues();
    expect(start.length).toBeGreaterThan(10);
    fireEvent.click(languageButton("bn"));
    currentLanguage = "bn";
    setMarket("us-stock-etf", currentLanguage);
    edit("trade.field.account", "9999");
    edit("trade.field.buy-price", "50");
    edit("trade.field.stop", "40");
    edit("trade.field.target", "70");
    edit("trade.field.shares-override", "");
    edit("trade.field.risk-percent", "3");
    edit("trade.setting.india-dp-charge", "1");
    edit("trade.edge.win-rate", "40");
    expect(inputValues()).not.toEqual(start);
    fireEvent.click(resetButton("bn"));
    expect(inputValues()).toEqual(start);
    expect(document.querySelector(".hh-root")?.getAttribute("lang")).toBe("bn");
  });
});

function resetButton(language: Language = "en"): HTMLElement {
  const label = text("trade.example.reset", language);
  const found = Array.from(document.querySelectorAll("button")).filter((b) => b.textContent === label);
  expect(found).toHaveLength(1);
  expect(found[0].closest("fieldset")).not.toBeNull();
  return found[0];
}

function precedes(a: Element, b: Element): boolean {
  return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

describe("Layout order and accessibility", () => {
  it("lays the fifteen sections out in DOM order, with the learn panel before the notes", () => {
    renderApp();
    const pick = (selector: string): Element => {
      const found = document.querySelector(selector);
      if (found === null) throw new Error("missing " + selector);
      return found;
    };
    const sections = [
      pick("h1"),
      pick(".hh-language"),
      // Changed in task 11.4: the example label moved into the More inputs block, after the main fieldset.
      pick("fieldset.trade-form"),
      pick(".trade-example-label"),
      pick(".trade-assumptions"),
      // Changed in task 11.7 (Requirement 137): the tiles, ladder and checks come before the other stones.
      pick(".trade-tiles"),
      pick(".trade-ladder"),
      // Changed in task 11.10 (Requirement 139): the checks section is now section.trade-checks-panel.
      pick(".trade-checks-panel"),
      // Changed in task 11.11 (Requirement 141.1, 141.9): the stones sit in section.trade-stone-area.
      pick(".trade-stone-area"),
      pick(".trade-learn-section"),
      pick(".trade-outputs"),
      pick(".trade-charges-section"),
      pick(".trade-break-even-section"),
      pick(".trade-edge-section"),
      pick(".trade-notes"),
    ];
    for (let i = 0; i + 1 < sections.length; i += 1) {
      expect(precedes(sections[i], sections[i + 1])).toBe(true);
    }
  });

  it("puts the zero-shares message after the fieldset and before the notes", () => {
    renderApp();
    edit("trade.field.account", "50");
    edit("trade.field.shares-override", "");
    const message = document.querySelector(".trade-zero-shares");
    expect(message).not.toBeNull();
    const fieldset = document.querySelector("fieldset.trade-form") as Element;
    expect(precedes(fieldset, message as Element)).toBe(true);
    expect(document.querySelector(".trade-outputs")).toBeNull();
  });

  it("puts the reset button first in the fieldset", () => {
    renderApp();
    // Changed in task 11.4: the reset button sits in the More inputs fieldset, after the example label.
    const first = document.querySelector("fieldset.trade-form-more > :nth-child(2)");
    expect(first).toBe(resetButton());
  });

  it("uses no tabindex above 0", () => {
    renderApp();
    for (const element of Array.from(document.querySelectorAll("[tabindex]"))) {
      expect(Number(element.getAttribute("tabindex"))).toBeLessThanOrEqual(0);
    }
  });

  it("keeps the keyboard focus on the toggle after a language change", () => {
    renderApp();
    const button = languageButton("bn");
    button.focus();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(document.activeElement).toBe(button);
    expect(document.activeElement?.closest(".hh-language")).not.toBeNull();
    const back = languageButton("en");
    back.focus();
    fireEvent.click(back);
    expect(document.activeElement).toBe(back);
  });
});
