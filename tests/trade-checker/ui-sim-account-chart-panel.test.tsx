// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import type { Language } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { CURRENCY_KEY } from "../../apps/trade-checker/src/currency";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { simulateAccounts } from "../../apps/trade-checker/src/simulator/accounts";
import { RUN_COUNT } from "../../apps/trade-checker/src/simulator/constants";
import { seedFor } from "../../apps/trade-checker/src/simulator/seed";
import { winBasisPoints } from "../../apps/trade-checker/src/simulator/win-rate";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { MONEY_DECIMALS } from "../../apps/trade-checker/ui/money-decimals";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { SimulatorPanel } from "../../apps/trade-checker/ui/simulator-panel";

afterEach(cleanup);

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);
const HIDDEN = text("trade.learn.hidden");

const analysis = (() => {
  const found = analyseTrade(toRaw({ ...initialForm(), winRate: "50", touched: true }));
  if (found.kind !== "ready") throw new Error("position is not ready");
  return found;
})();
const symbol = text(CURRENCY_KEY[analysis.trade.profile]);
const WIN_TEXT = displayNumber(analysis.position.netTargetProfit, MONEY_DECIMALS);
const LOSS_TEXT = displayNumber(analysis.position.netStopLoss, MONEY_DECIMALS);

// Hand-worked: the Starting_Example at 50 percent wins, 100 trades, seed counter 0. The chart band comes from the one
// account simulation. Its last sampled trade is trade 100 (k = min(100, 100) = 100, so every trade is sampled).
// The summary shows that point's 50th, 5th and 95th percentile as money with 2 decimals.
const { band } = simulateAccounts(
  winBasisPoints(50),
  100,
  RUN_COUNT,
  seedFor(0),
  analysis.trade.account,
  analysis.position.netTargetProfit,
  analysis.position.netStopLoss,
);
const last = band[band.length - 1];
if (last === undefined) throw new Error("no band");
const MIDDLE = `${symbol}${displayNumber(last.middle, 2)}`;
const LOW = `${symbol}${displayNumber(last.low, 2)}`;
const HIGH = `${symbol}${displayNumber(last.high, 2)}`;

function page(hidden: readonly string[], tradesText = "100", language: Language = "en"): void {
  render(
    <SimulatorPanel
      analysis={analysis}
      tradesText={tradesText}
      streakText="5"
      seedCounter={0}
      dispatch={vi.fn()}
      disabled={false}
      currencySymbol={text(CURRENCY_KEY[analysis.trade.profile], language)}
      fmt={createFormatter(new Set(hidden), text("trade.learn.hidden", language))}
      t={(key) => text(key, language)}
    />,
  );
}

const whole = (): string => document.body.textContent ?? "";
const summary = (): string => document.querySelector(".trade-account-summary")?.textContent ?? "";

describe("Account_Panel in the Simulate Card (Requirements 154, 155.4, 157, 159)", () => {
  it("sits after the Histogram_Panel in one wrapper, between the line and the result sentences", () => {
    page([]);
    const card = document.querySelector(".trade-sim");
    const wrapper = document.querySelector(".trade-sim-charts");
    expect(wrapper?.parentElement).toBe(card);
    expect(Array.from(wrapper?.children ?? []).map((c) => c.className)).toEqual(["trade-histogram", "trade-account-panel"]);
    expect(document.querySelector(".trade-sim-results")?.contains(wrapper ?? null)).toBe(false);
    const children = Array.from(card?.children ?? []);
    expect(children.indexOf(wrapper as Element)).toBeLessThan(children.indexOf(document.querySelector(".trade-sim-results") as Element));
  });

  it("draws the band of the one account simulation and writes its last point in the summary", () => {
    page([]);
    expect(document.querySelector(".trade-account-title")?.textContent).toBe("Account over 100 trades");
    const start = `${symbol}${displayNumber(analysis.trade.account, 2)}`;
    expect(summary()).toBe(
      fillTemplate(text("trade.account.summary-start"), { start }) +
        fillTemplate(text("trade.account.summary-typical"), { trades: "100", middle: MIDDLE }) +
        fillTemplate(text("trade.account.summary-range"), { low: LOW, high: HIGH }),
    );
    // One point for each sampled trade: 100 trades per run, so 101 points. The outline holds each point twice, plus the close.
    const path = document.querySelector(".trade-account-band")?.getAttribute("d") ?? "";
    expect(path.match(/[ML]/g)?.length).toBe(2 * band.length);
    expect(document.querySelector(".trade-account-middle")?.getAttribute("points")?.split(" ")).toHaveLength(band.length);
  });

  it("shows no chart while a simulator input is invalid", () => {
    page([], "0");
    expect(document.querySelector(".trade-sim-charts")).toBeNull();
    expect(document.querySelector(".trade-account-panel")).toBeNull();
  });

  it("shows the Bengali title in Bengali", () => {
    page([], "100", "bn");
    expect(document.querySelector(".trade-account-title")?.textContent).toBe(
      fillTemplate(text("trade.account.title", "bn"), { trades: "100" }),
    );
  });

  it.each([
    ["only the win size", [WIN_TEXT]],
    ["only the loss size", [LOSS_TEXT]],
    ["both sizes", [WIN_TEXT, LOSS_TEXT]],
  ] as const)("keeps the title and shows the hidden label alone while %s is hidden", (_name, hidden) => {
    // Property 16 on the Card: no balance, middle, low or high value and no caption is anywhere in the document.
    page(hidden);
    const panel = document.querySelector(".trade-account-panel");
    expect(panel?.textContent).toBe(`Account over 100 trades${HIDDEN}`);
    expect(document.querySelector(".trade-account-svg")).toBeNull();
    for (const figure of [MIDDLE, LOW, HIGH]) expect(whole()).not.toContain(figure);
    expect(whole()).not.toContain(text("trade.account.legend-line"));
    expect(whole()).not.toContain(text("trade.account.legend-band"));
    // The histogram is not touched by a hidden size.
    expect(document.querySelector(".trade-histogram-svg")).not.toBeNull();
  });

  it("shows the figures again when neither size is hidden", () => {
    page(["7"]);
    expect(document.querySelector(".trade-account-svg")).not.toBeNull();
    expect(whole()).toContain(text("trade.account.legend-line"));
    expect(whole()).toContain(text("trade.account.legend-band"));
  });
});
