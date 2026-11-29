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

function controls(label: string): HTMLInputElement[] {
  return Array.from(document.querySelectorAll("label"))
    .filter((l) => l.textContent === label)
    .map((l) => document.getElementById(l.htmlFor) as HTMLInputElement);
}

function edit(labelKey: string, value: string): void {
  const found = controls(text(labelKey));
  expect(found).toHaveLength(1);
  fireEvent.change(found[0], { target: { value } });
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

const pageText = (): string => document.body.textContent ?? "";
// The stones in document order: the Verdict_Card (only while a warning fired) and then the list items.
const tombstones = (): number =>
  document.querySelectorAll(".trade-verdict-card.trade-tombstone, ul.trade-tombstones > li").length;

describe("Trade_UI edge panel", () => {
  it("shows the prompt and no value while the win rate is empty", () => {
    setFixture();
    expect(pageText()).toContain(text("trade.edge.prompt"));
    expect(pageText()).not.toContain(text("trade.edge.value"));
  });

  it("shows 776.48 for a 40% win rate on the Fixture", () => {
    setFixture();
    // Net target profit 9767.14474, net stop loss 5217.29417 (Fixture).
    // Edge = 0.4 x 9767.14474 - 0.6 x 5217.29417 = 3906.857896 - 3130.376502 = 776.481394 -> 776.48
    edit("trade.edge.win-rate", "40");
    expect(pageText()).toContain(text("trade.edge.value"));
    expect(pageText()).toContain("776.48");
    expect(pageText()).not.toContain(text("trade.edge.prompt"));
    expect(pageText()).toContain(text("trade.edge.assumption-identical"));
    expect(pageText()).toContain(text("trade.edge.assumption-typed"));
  });

  it("shows only the win-rate error for a bad win rate and keeps outputs and Tombstones", () => {
    setFixture();
    const before = tombstones();
    edit("trade.edge.win-rate", "150");
    expect(pageText()).toContain(text("trade.rule.win-rate-invalid"));
    expect(document.querySelectorAll(".trade-field-error")).toHaveLength(1);
    expect(pageText()).not.toContain(text("trade.edge.value"));
    expect(pageText()).toContain("1002.23");
    expect(before).toBe(1);
    expect(tombstones()).toBe(before);
  });

  it("has the win-rate input exactly once, outside the fieldset", () => {
    setFixture();
    const found = controls(text("trade.edge.win-rate"));
    expect(found).toHaveLength(1);
    expect(found[0].closest("fieldset")).toBeNull();
    expect(controls(text("trade.field.win-rate"))).toHaveLength(1);
  });
});
