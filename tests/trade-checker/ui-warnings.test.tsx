// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { setMarket } from "../helpers/set-market";

afterEach(() => {
  cleanup();
});

const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

function control(label: string): HTMLInputElement | HTMLSelectElement {
  const labels = Array.from(document.querySelectorAll("label")).filter((l) => l.textContent === label);
  expect(labels).toHaveLength(1);
  return document.getElementById(labels[0].htmlFor) as HTMLInputElement | HTMLSelectElement;
}

function edit(labelKey: string, value: string): void {
  fireEvent.change(control(text(labelKey)), { target: { value } });
}

// The Fixture: India stock delivery, brokerage 0, DP charge 0, account 500000,
// risk 1%, buy 1000, stop 950, target 1100, shares from the formula.
function setFixture(): void {
  render(<TradeApp applyTitle={vi.fn()} />);
  setMarket("india-stock-delivery");
  edit("trade.field.account", "500000");
  edit("trade.field.buy-price", "1000");
  edit("trade.field.stop", "950");
  edit("trade.field.target", "1100");
  edit("trade.field.shares-override", "");
  edit("trade.field.risk-percent", "1");
  edit("trade.setting.india-brokerage", "0");
  edit("trade.setting.india-dp-charge", "0");
}

// The stones in document order: the Verdict_Card (only while a warning fired) and then the list items.
const stoneElements = (): Element[] =>
  Array.from(document.querySelectorAll(".trade-verdict-card.trade-tombstone, ul.trade-tombstones > li"));
// A stone's text is the headline, a space and the body, without the verdict count line. The card is read by
// position (its text column holds eyebrow, headline, body), so the read works after the classes are removed.
const stoneText = (el: Element): string => {
  if (el.tagName === "LI") return el.textContent ?? "";
  const [, headline, body] = Array.from(el.lastElementChild?.children ?? []);
  return (headline?.textContent ?? "") + " " + (body?.textContent ?? "");
};
const tombstones = (): string[] => stoneElements().map(stoneText);
const pageText = (): string => document.body.textContent ?? "";

describe("Trade_UI Tombstones and break-even", () => {
  it("shows five Tombstones on load with the Starting_Example numbers", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    // Shares 12, buy 100, stop 96, target 104, account 2000 (working: Requirement 15.6).
    // Risk 48 = 2.40% of 2000. Costs 18.06 at target (37.62% of 48 gross profit),
    // 17.96 at stop (37.42% of 1R). Net target profit 29.94, R 29.94 / 48 = 0.62.
    // Position 1200 = 60.00% of 2000.
    const stones = tombstones();
    expect(stones).toHaveLength(5);
    const all = pageText();
    for (const expected of ["48.00", "18.06", "17.96", "29.94", "0.62", "2.40", "37.62", "60.00", "37.42"]) {
      expect(all).toContain(expected);
    }
  });

  it("holds the name, observed value and threshold in the Tombstone text, with no class needed", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const stones = tombstones();
    const expected = [
      ["risk-of-account", "2.40", "2.00"],
      ["cost-of-target-profit", "37.62", "20.00"],
      ["reward-multiple", "0.62", "2.00"],
      ["size-of-account", "60.00", "50.00"],
      ["cost-of-risk", "37.42", "25.00"],
    ];
    for (const [id, observed, threshold] of expected) {
      const template = text("trade.warning." + id);
      const head = template.slice(0, template.indexOf("{"));
      const stone = stones.find((s) => s.startsWith(head));
      expect(stone).toBeDefined();
      expect(stone).toContain(observed);
      expect(stone).toContain(threshold);
      expect(stone).not.toContain("{");
    }
    // Keep the same elements (the card and the list items), remove their classes, and compare their text.
    const elements = stoneElements();
    for (const el of elements) {
      el.removeAttribute("class");
    }
    expect(elements.map(stoneText)).toEqual(stones);
  });

  it("shows only the reward-multiple Tombstone for the Fixture, with its break-even numbers", () => {
    setFixture();
    // Reward 1.95R is under 2. Risk 1%, costs 2.33% and 4.35%, size 20% stay under their limits.
    // Break-even price 1002.23 and win rate 5217.29 / (9767.14 + 5217.29) = 34.82%.
    const stones = tombstones();
    expect(stones).toHaveLength(1);
    expect(stones[0]).toContain("1.95");
    const all = pageText();
    expect(all).toContain("1002.23");
    expect(all).toContain("34.82");
    expect(all).toContain(text("trade.break-even-win-rate.assumption"));
    expect(all).toContain(text("trade.break-even.grid-note"));
  });

  it("shows no Tombstone for a Warning that has not fired", () => {
    setFixture();
    edit("trade.field.target", "1200");
    expect(tombstones()).toHaveLength(0);
    expect(document.querySelector("ul.trade-tombstones")).toBeNull();
  });

  it("shows the tick note for india-stock-delivery only", () => {
    setFixture();
    expect(pageText()).toContain(text("trade.break-even.tick-note"));
    setMarket("india-etf-delivery");
    expect(pageText()).not.toContain(text("trade.break-even.tick-note"));
    setMarket("us-stock-etf");
    expect(pageText()).not.toContain(text("trade.break-even.tick-note"));
  });

  it("shows the not-found message for buy 5 and Shares 1", () => {
    setFixture();
    edit("trade.setting.india-dp-charge", "15.34");
    edit("trade.field.buy-price", "5");
    edit("trade.field.stop", "4");
    edit("trade.field.target", "6");
    edit("trade.field.shares-override", "1");
    expect(pageText()).toContain(text("trade.break-even.not-found"));
    expect(pageText()).not.toContain(text("trade.break-even.price"));
  });
});
