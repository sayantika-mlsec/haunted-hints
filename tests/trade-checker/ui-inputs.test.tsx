// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { PROFILES } from "../../apps/trade-checker/fees/types";
import { DEFAULT_SETTINGS, SETTING_FIELDS } from "../../apps/trade-checker/src/settings";
import { ruleKey } from "../../apps/trade-checker/src/rule-errors";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { setMarket } from "../helpers/set-market";

afterEach(() => {
  cleanup();
});

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);

function renderApp(): void {
  render(<TradeApp applyTitle={vi.fn()} />);
}

function control(label: string): HTMLInputElement | HTMLSelectElement {
  const labels = Array.from(document.querySelectorAll("label")).filter((l) => l.textContent === label);
  expect(labels).toHaveLength(1);
  const id = labels[0].htmlFor;
  const element = document.getElementById(id);
  if (element === null) throw new Error("label is not linked to a control: " + label);
  return element as HTMLInputElement | HTMLSelectElement;
}

function edit(label: string, value: string): void {
  fireEvent.change(control(label), { target: { value } });
}

function switchTo(language: Language): void {
  const button = document.querySelector(`.hh-language button[lang="${language}"]`);
  if (button === null) throw new Error("no language button");
  fireEvent.click(button);
}

const hasOutputs = (): boolean => document.querySelector(".trade-outputs") !== null;

describe("Trade_UI inputs", () => {
  it("gives every input a visible label linked by htmlFor and id, all inside one fieldset", () => {
    renderApp();
    const controls = Array.from(document.querySelectorAll("input, select"));
    // Changed in task 6.6: the win-rate input (edge panel) sits outside the fieldset, so it adds one control.
    const WIN_RATE_INPUTS = 1;
    // Changed in task 9.1: the stop slider and the target slider add two controls inside the fieldset.
    // Changed in task 11.4: the Risk slider adds a third range input.
    const SLIDER_INPUTS = 3;
    // Changed in 5.4 step B: the market select is gone (toggle and chips are buttons), so the leading 1 + is removed. 17 in total.
    expect(controls.length).toBe(6 + SETTING_FIELDS.length + 5 + WIN_RATE_INPUTS + SLIDER_INPUTS);
    // Changed in task 11.4: the Risk slider is named by aria-labelledby (its label text belongs to the Risk number box).
    let namedByIds = 0;
    for (const element of controls) {
      const labelledBy = element.getAttribute("aria-labelledby");
      if (element.getAttribute("type") === "range" && labelledBy !== null) {
        namedByIds += 1;
        const ids = labelledBy.split(/\s+/).filter((id) => id !== "");
        expect(ids.length).toBeGreaterThan(0);
        for (const id of ids) {
          const target = document.getElementById(id);
          expect(target).not.toBeNull();
          expect((target?.textContent ?? "").trim()).not.toBe("");
        }
        continue;
      }
      const label = document.querySelector(`label[for="${element.id}"]`);
      expect(label).not.toBeNull();
      expect((label?.textContent ?? "").trim()).not.toBe("");
    }
    expect(namedByIds).toBe(1);
    // Changed in task 11.4: three fieldsets (main, More inputs, Warning limits); every input but the win rate is in one of them.
    expect(document.querySelectorAll("fieldset")).toHaveLength(3);
    expect(document.querySelectorAll("fieldset input, fieldset select")).toHaveLength(controls.length - WIN_RATE_INPUTS);
  });

  it("sets aria-invalid and aria-describedby on a bad input and removes both when it clears", () => {
    renderApp();
    const label = text("trade.field.account");
    expect(control(label).getAttribute("aria-invalid")).toBeNull();
    expect(control(label).getAttribute("aria-describedby")).toBeNull();

    edit(label, "abc");
    const bad = control(label);
    expect(bad.getAttribute("aria-invalid")).toBe("true");
    const describedBy = bad.getAttribute("aria-describedby");
    expect(describedBy).not.toBeNull();
    // The error text is the text of the key trade.rule.account-invalid.
    expect(document.getElementById(describedBy ?? "")?.textContent).toBe(text(ruleKey("account-invalid")));

    edit(label, "2000");
    expect(control(label).getAttribute("aria-invalid")).toBeNull();
    expect(control(label).getAttribute("aria-describedby")).toBeNull();
    expect(document.getElementById(describedBy ?? "")).toBeNull();
  });

  it("shows the rule text next to the input named by the path", () => {
    renderApp();
    // Stop 100 is not below the buy price 100.
    edit(text("trade.field.stop"), "100");
    const stop = control(text("trade.field.stop"));
    expect(document.getElementById(stop.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      text(ruleKey("stop-not-below-buy")),
    );
    edit(text("trade.setting.us-commission"), "-1");
    const setting = control(text("trade.setting.us-commission"));
    expect(document.getElementById(setting.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      text(ruleKey("setting-invalid")),
    );
    edit(text("trade.threshold.risk-of-account"), "101");
    const threshold = control(text("trade.threshold.risk-of-account"));
    expect(document.getElementById(threshold.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      text(ruleKey("threshold-invalid")),
    );
  });

  it("shows no outputs while an error exists", () => {
    renderApp();
    expect(hasOutputs()).toBe(true);
    edit(text("trade.field.buy-price"), "");
    expect(hasOutputs()).toBe(false);
    edit(text("trade.field.buy-price"), "100");
    expect(hasOutputs()).toBe(true);
  });

  it("shows the zero-shares causes", () => {
    renderApp();
    edit(text("trade.field.shares-override"), "");
    edit(text("trade.field.account"), "50");
    expect(hasOutputs()).toBe(false);
    const items = Array.from(document.querySelectorAll(".trade-zero-shares li")).map((li) => li.textContent);
    // Risk: 50 x 1% = 0.50 over a 4 loss per share is 0. Afford: 50 / 100 is 0.
    expect(items).toEqual([text("trade.shares-zero.risk"), text("trade.shares-zero.afford")]);
  });

  it("offers the three markets", () => {
    // Changed in 5.4: the market select became a toggle and chips. The toggle has US and India; the chips (India only) have Stock and ETF.
    renderApp();
    expect(document.querySelectorAll("select")).toHaveLength(0);
    const pressedButtons = (): string[] =>
      Array.from(document.querySelectorAll(".trade-market-group button"))
        .filter((b) => b.getAttribute("aria-pressed") === "true")
        .map((b) => (b.textContent ?? "").replace("\u2713 ", ""));
    const allButtons = (): string[] =>
      Array.from(document.querySelectorAll(".trade-market-group button")).map((b) => (b.textContent ?? "").replace("\u2713 ", ""));
    const US = text("trade.market-toggle.us");
    const INDIA = text("trade.market-toggle.india");
    const STOCK = text("trade.market-toggle.stock");
    const ETF = text("trade.market-toggle.etf");
    // Each profile id is reached by its own buttons, and selects exactly that one.
    const expected: Record<(typeof PROFILES)[number], { all: string[]; pressed: string[] }> = {
      "us-stock-etf": { all: [INDIA, US], pressed: [US] },
      "india-stock-delivery": { all: [INDIA, US, STOCK, ETF], pressed: [INDIA, STOCK] },
      "india-etf-delivery": { all: [INDIA, US, STOCK, ETF], pressed: [INDIA, ETF] },
    };
    expect(Object.keys(expected).sort()).toEqual([...PROFILES].sort());
    expect(PROFILES).toHaveLength(3);
    for (const id of PROFILES) {
      setMarket(id);
      expect(allButtons()).toEqual(expected[id].all);
      expect(pressedButtons()).toEqual(expected[id].pressed);
    }
  });
  it("starts the Cost_Settings at DEFAULT_SETTINGS", () => {
    renderApp();
    const labels = {
      indiaBrokerage: "trade.setting.india-brokerage",
      indiaDpCharge: "trade.setting.india-dp-charge",
      usCommission: "trade.setting.us-commission",
    } as const;
    for (const field of SETTING_FIELDS) {
      expect(control(text(labels[field])).value).toBe(String(DEFAULT_SETTINGS[field]));
    }
  });

  it("keeps every input value when the language changes", () => {
    renderApp();
    edit(text("trade.field.account"), "3500");
    edit(text("trade.field.stop"), "abc");
    edit(text("trade.setting.india-brokerage"), "7");
    edit(text("trade.threshold.cost-of-risk"), "30");
    const before = Array.from(document.querySelectorAll("input, select")).map((e) => (e as HTMLInputElement).value);
    switchTo("bn");
    const after = Array.from(document.querySelectorAll("input, select")).map((e) => (e as HTMLInputElement).value);
    expect(after).toEqual(before);
    expect(control(text("trade.field.account", "bn")).value).toBe("3500");
    const stop = control(text("trade.field.stop", "bn"));
    expect(document.getElementById(stop.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      text(ruleKey("stop-invalid"), "bn"),
    );
  });
});
