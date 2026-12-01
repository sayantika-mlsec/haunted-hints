// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import { calculateCosts } from "../../apps/trade-checker/src/costs";
import { chargeKey, TOTAL_KEYS } from "../../apps/trade-checker/src/keys";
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

const shown = (): string[] => Array.from(document.querySelectorAll(".trade-number")).map((e) => e.textContent ?? "");
const paragraphs = (): string[] => Array.from(document.querySelectorAll("p")).map((p) => p.textContent ?? "");

describe("Trade_UI outputs", () => {
  it("shows the Fixture numbers", () => {
    setFixture();
    // Risk amount 500000 x 1% = 5000. Per share 1000 - 950 = 50. Shares 5000 / 50 = 100.
    // 1R = 100 x 50 = 5000. Net target profit 10000 - 232.86 = 9767.14.
    // Net stop loss 5000 + 217.29 = 5217.29. R-multiple 9767.14 / 5000 = 1.95.
    const numbers = shown();
    for (const expected of ["100", "5000.00", "232.86", "9767.14", "1.95", "217.29", "5217.29"]) {
      expect(numbers).toContain(expected);
    }
    expect(document.querySelector(".trade-outputs")?.textContent).toContain(text("trade.shares.source-formula"));
  });

  it("shows the currency symbol from the market", () => {
    setFixture();
    const symbols = Array.from(document.querySelectorAll(".trade-currency")).map((e) => e.textContent);
    expect(symbols.length).toBeGreaterThan(0);
    expect(new Set(symbols)).toEqual(new Set([text("trade.currency.inr")]));
    setMarket("us-stock-etf");
    const us = Array.from(document.querySelectorAll(".trade-currency")).map((e) => e.textContent);
    expect(new Set(us)).toEqual(new Set([text("trade.currency.usd")]));
  });

  it("shows each charge line with its name and amount, and the totals", () => {
    setFixture();
    const settings = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 };
    const exits: readonly { readonly price: number; readonly table: number }[] = [
      { price: 1100, table: 0 },
      { price: 950, table: 1 },
    ];
    for (const exit of exits) {
      const result = calculateCosts("india-stock-delivery", settings, 100, 1000, exit.price);
      if (!result.ok) throw new Error("costs failed");
      const table = document.querySelectorAll("table.trade-charges")[exit.table];
      const lineRows = Array.from(table.querySelectorAll("tr.trade-charge-line")).map((tr) => [
        tr.querySelector("th")?.textContent,
        tr.querySelector(".trade-number")?.textContent,
      ]);
      const buyLines = result.lines.filter((l) => l.side === "buy");
      const sellLines = result.lines.filter((l) => l.side === "sell");
      const expected = [...buyLines, ...sellLines].map((l) => [
        text(chargeKey(l.charge)),
        displayNumber(l.amount, 2),
      ]);
      expect(lineRows).toEqual(expected);
      expect(lineRows.length).toBeGreaterThan(0);
      const totals = Array.from(table.querySelectorAll("tr.trade-charge-total")).map((tr) => [
        tr.querySelector("th")?.textContent,
        tr.querySelector(".trade-number")?.textContent,
      ]);
      expect(totals).toEqual([
        [text(TOTAL_KEYS.buySide), displayNumber(result.buySideTotal, 2)],
        [text(TOTAL_KEYS.sellSide), displayNumber(result.sellSideTotal, 2)],
        [text(TOTAL_KEYS.roundTrip), displayNumber(result.roundTripTotal, 2)],
      ]);
    }
    expect(Array.from(document.querySelectorAll("caption")).map((c) => c.textContent)).toEqual([
      text("trade.checks.charges-title"),
      text("trade.output.charges-at-target"),
      text("trade.output.charges-at-stop"),
    ]);
  });

  it("shows the scope note, the 1R text, the two-exits statement and the rounding statements", () => {
    setFixture();
    const notes = paragraphs();
    for (const key of [
      "trade.scope-note",
      "trade.note.one-r",
      "trade.note.two-exits",
      "trade.rounding.down",
      "trade.rounding.up",
      "trade.rounding.display-only",
      "trade.note.india-rounding",
    ]) {
      expect(notes).toContain(text(key));
    }
  });

  it("leaves out the India no-rounding note for the US market", () => {
    setFixture();
    setMarket("us-stock-etf");
    expect(paragraphs()).not.toContain(text("trade.note.india-rounding"));
    expect(paragraphs()).toContain(text("trade.scope-note"));
  });

  it("shows no results and no notes while an error exists", () => {
    setFixture();
    edit("trade.field.buy-price", "");
    expect(document.querySelector(".trade-outputs")).toBeNull();
    expect(document.querySelector(".trade-notes")).toBeNull();
    expect(document.querySelector("table.trade-charges")).toBeNull();
  });
});
