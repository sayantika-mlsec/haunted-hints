// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { splitSign } from "../../apps/trade-checker/ui/display";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { setMarket } from "../helpers/set-market";
afterEach(() => {
  cleanup();
});
const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
function edit(labelKey: string, value: string): void {
  const found = Array.from(document.querySelectorAll("label")).filter((l) => l.textContent === text(labelKey));
  expect(found).toHaveLength(1);
  fireEvent.change(document.getElementById(found[0].htmlFor) as HTMLInputElement, { target: { value } });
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
const edgeLine = (): HTMLElement => document.querySelector(".trade-edge-value") as HTMLElement;
describe("splitSign", () => {
  it("splits a leading hyphen-minus", () => {
    expect(splitSign("-18.01")).toEqual({ sign: "-", digits: "18.01" });
  });
  it("splits a leading Unicode minus", () => {
    expect(splitSign("\u221218.01")).toEqual({ sign: "\u2212", digits: "18.01" });
  });
  it("leaves an unsigned number alone", () => {
    expect(splitSign("18.01")).toEqual({ sign: "", digits: "18.01" });
  });
  it("leaves the hidden-answer placeholder unchanged", () => {
    const hidden = text("trade.learn.hidden");
    expect(splitSign(hidden)).toEqual({ sign: "", digits: hidden });
  });
});
describe("Trade_UI money sign", () => {
  it("puts the minus before the symbol when the edge is below zero", () => {
    setFixture();
    // Net target profit 9767.14474, net stop loss 5217.29417 (Fixture).
    // Edge at 30% = 0.3 x 9767.14474 - 0.7 x 5217.29417 = 2930.143422 - 3652.105919 = -721.962497 -> -721.96
    edit("trade.edge.win-rate", "30");
    const spans = Array.from((edgeLine().querySelector(".trade-value") as HTMLElement).querySelectorAll("span"));
    expect(spans.map((s) => s.className)).toEqual(["trade-sign", "trade-currency", "trade-number"]);
    expect(spans[0].textContent).toBe("-");
    expect(spans[1].textContent).toBe("\u20B9");
    expect(spans[2].textContent).toBe("721.96");
    expect(edgeLine().textContent).toContain("-\u20B9721.96");
    expect(edgeLine().textContent).not.toContain("\u20B9-");
  });
  it("shows no sign element when the edge is above zero", () => {
    setFixture();
    // Edge at 40% = 0.4 x 9767.14474 - 0.6 x 5217.29417 = 776.481394 -> 776.48
    edit("trade.edge.win-rate", "40");
    expect(edgeLine().querySelector(".trade-sign")).toBeNull();
    expect(edgeLine().querySelector(".trade-number")?.textContent).toBe("776.48");
    expect(edgeLine().textContent).toContain("\u20B9776.48");
  });
});