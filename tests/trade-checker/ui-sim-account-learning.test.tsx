// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { CURRENCY_KEY } from "../../apps/trade-checker/src/currency";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { simulateAccounts } from "../../apps/trade-checker/src/simulator/accounts";
import { RUN_COUNT } from "../../apps/trade-checker/src/simulator/constants";
import { streakLossPercent } from "../../apps/trade-checker/src/simulator/figures";
import { HIGH_PERCENT, MEDIAN_PERCENT, valueAtPercent } from "../../apps/trade-checker/src/simulator/percentile";
import { seedFor } from "../../apps/trade-checker/src/simulator/seed";
import { winBasisPoints } from "../../apps/trade-checker/src/simulator/win-rate";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { MONEY_DECIMALS } from "../../apps/trade-checker/ui/money-decimals";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { SimStage } from "../../apps/trade-checker/ui/sim-stage";
import { SimulatorPanel } from "../../apps/trade-checker/ui/simulator-panel";

afterEach(cleanup);

const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const HIDDEN = text("trade.learn.hidden");

const analysis = (() => {
  const found = analyseTrade(toRaw({ ...initialForm(), winRate: "50", touched: true }));
  if (found.kind !== "ready") throw new Error("position is not ready");
  return found;
})();

// Hand-worked: the Starting_Example at 50 percent wins, 100 trades, seed counter 0. The drop list comes from the account
// simulation. The tiles show its 50th and 95th nearest-rank percentiles with 1 decimal and a percent sign, for example
// "12.5%". The Risk per trade row shows the loss size / account x 100 with 2 decimals and a percent sign.
const { drops } = simulateAccounts(
  winBasisPoints(50),
  100,
  RUN_COUNT,
  seedFor(0),
  analysis.trade.account,
  analysis.position.netTargetProfit,
  analysis.position.netStopLoss,
);
const TYPICAL = `${displayNumber(valueAtPercent(drops, MEDIAN_PERCENT), 1)}%`;
const BAD = `${displayNumber(valueAtPercent(drops, HIGH_PERCENT), 1)}%`;
const RISK = displayNumber(streakLossPercent(analysis.position.netStopLoss, analysis.trade.account), 2);
const RISK_TEXT = fillTemplate(text("trade.sim.risk-per-trade"), { percent: RISK });
const WIN_TEXT = displayNumber(analysis.position.netTargetProfit, MONEY_DECIMALS);
const LOSS_TEXT = displayNumber(analysis.position.netStopLoss, MONEY_DECIMALS);

/** The Stage and the Card in one document, so the whole text can be scanned. */
function page(hidden: readonly string[]): void {
  const props = {
    analysis,
    tradesText: "100",
    streakText: "5",
    dispatch: vi.fn(),
    disabled: false,
    currencySymbol: text(CURRENCY_KEY[analysis.trade.profile]),
    fmt: createFormatter(new Set(hidden), HIDDEN),
    t: text,
  };
  render(
    <div>
      <SimStage {...props} winRateText="50" winRateError={null} shown />
      <SimulatorPanel {...props} seedCounter={0} />
    </div>,
  );
}

const tileValue = (name: string): string =>
  document.querySelector(`.trade-sim-tile-${name} .trade-sim-tile-value`)?.textContent ?? "";
const riskValue = (): string => document.querySelector(".trade-sim-risk-value")?.textContent ?? "";
const whole = (): string => document.body.textContent ?? "";

describe("Learning mode hides the account figures (Requirement 157)", () => {
  it("shows the two drop tiles and the Risk row when nothing is hidden", () => {
    page([]);
    expect(tileValue("drop-typical")).toBe(TYPICAL);
    expect(tileValue("drop-bad")).toBe(BAD);
    expect(riskValue()).toBe(RISK_TEXT);
  });

  it("hides both drop tiles when only the win size is hidden, and the Risk row follows the loss size only", () => {
    page([WIN_TEXT]);
    expect(tileValue("drop-typical")).toBe(HIDDEN);
    expect(tileValue("drop-bad")).toBe(HIDDEN);
    expect(whole()).not.toContain(TYPICAL);
    expect(whole()).not.toContain(BAD);
    expect(riskValue()).toBe(RISK_TEXT);
  });

  it("hides both drop tiles and the Risk row when only the loss size is hidden", () => {
    page([LOSS_TEXT]);
    expect(tileValue("drop-typical")).toBe(HIDDEN);
    expect(tileValue("drop-bad")).toBe(HIDDEN);
    expect(riskValue()).toBe(HIDDEN);
    expect(whole()).not.toContain(TYPICAL);
    expect(whole()).not.toContain(BAD);
    expect(whole()).not.toContain(RISK_TEXT);
    expect(whole()).not.toContain(`${RISK}%`);
  });

  it("hides every account figure when both sizes are hidden", () => {
    page([WIN_TEXT, LOSS_TEXT]);
    expect(tileValue("drop-typical")).toBe(HIDDEN);
    expect(tileValue("drop-bad")).toBe(HIDDEN);
    expect(riskValue()).toBe(HIDDEN);
    for (const figure of [TYPICAL, BAD, RISK_TEXT, `${RISK}%`]) expect(whole()).not.toContain(figure);
  });
});
