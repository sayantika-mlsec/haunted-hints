// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import type { Language } from "skeleton";
import type { ReadyAnalysis } from "../../apps/trade-checker/src/learn/run-entries";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { SimStage } from "../../apps/trade-checker/ui/sim-stage";

afterEach(cleanup);

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);

const WIN_SIZE = 120;
const LOSS_SIZE = 50;
const ACCOUNT = 1000;

/** A ready Simulate Stage: win rate typed, win size 120, loss size 50, account 1000. */
function stage(hidden: readonly string[] = [], language: Language = "en"): void {
  const analysis = {
    edge: { status: "ok" },
    winRateError: null,
    trade: { account: ACCOUNT, winRate: 50 },
    position: { netTargetProfit: WIN_SIZE, netStopLoss: LOSS_SIZE },
  } as unknown as ReadyAnalysis;
  render(
    <SimStage
      analysis={analysis}
      winRateText="50"
      winRateError={null}
      tradesText="100"
      streakText="5"
      dispatch={vi.fn()}
      disabled={false}
      currencySymbol="$"
      fmt={createFormatter(new Set(hidden), text("trade.learn.hidden", language))}
      t={(key) => text(key, language)}
      shown
    />,
  );
}

function row(): Element {
  const found = document.querySelector(".trade-sim-risk-fact");
  if (found === null) throw new Error("no risk row");
  return found;
}

describe("Risk per trade row (Requirement 152)", () => {
  it("shows the loss size as a share of the account, with 2 decimals", () => {
    // Loss size 50 on account 1000: 50 / 1000 x 100 = 5, shown as 5.00. The text reads "5.00% of account, costs included".
    stage();
    expect(row().querySelector(".trade-sim-fact-label")?.textContent).toBe("Risk per trade");
    expect(row().querySelector(".trade-sim-risk-value")?.textContent).toBe("5.00% of account, costs included");
    expect(row().querySelector(".trade-sim-risk-value")?.textContent).toBe(
      fillTemplate(text("trade.sim.risk-per-trade"), { percent: displayNumber((LOSS_SIZE / ACCOUNT) * 100, 2) }),
    );
  });

  it("reads the label from its own key and the value from the value key, in Bengali too", () => {
    stage([], "bn");
    expect(row().querySelector(".trade-sim-fact-label")?.textContent).toBe(text("trade.sim.stage.risk-per-trade", "bn"));
    expect(row().querySelector(".trade-sim-risk-value")?.textContent).toBe(
      fillTemplate(text("trade.sim.risk-per-trade", "bn"), { percent: displayNumber(5, 2) }),
    );
  });

  it("sits directly under the Loss size row", () => {
    stage();
    const loss = document.querySelector(".trade-sim-loss-size");
    expect(loss).not.toBeNull();
    expect(row().previousElementSibling).toBe(loss);
  });

  it("is plain text: no input, no button, no tab stop", () => {
    stage();
    expect(row().querySelector("input, select, textarea, button, a, [tabindex]")).toBeNull();
    expect(row().hasAttribute("tabindex")).toBe(false);
    expect(row().tagName).toBe("P");
  });

  it("leaves the Loss size row as it was", () => {
    stage();
    expect(document.querySelector(".trade-sim-loss-size .trade-sim-fact-value")?.textContent).toBe(`$${displayNumber(LOSS_SIZE, 2)}`);
    expect(document.querySelector(".trade-sim-loss-size")?.textContent).not.toContain("%");
  });

  it("shows the hidden label alone, with no percent sign and no 'of account' text, while the loss size is hidden", () => {
    stage([displayNumber(LOSS_SIZE, 2)]);
    expect(row().querySelector(".trade-sim-risk-value")?.textContent).toBe(text("trade.learn.hidden"));
    expect(row().textContent).not.toContain("%");
    expect(row().textContent).not.toContain("of account");
    expect(row().textContent).not.toMatch(/[0-9]/);
  });

  it("follows the loss size flag only: a hidden win size leaves the row showing", () => {
    stage([displayNumber(WIN_SIZE, 2)]);
    expect(row().querySelector(".trade-sim-risk-value")?.textContent).toBe("5.00% of account, costs included");
  });

  it("shows no row before the win rate is ready", () => {
    const analysis = { edge: { status: "none" }, winRateError: null, trade: { account: ACCOUNT, winRate: 50 }, position: {} };
    render(
      <SimStage
        analysis={analysis as unknown as ReadyAnalysis}
        winRateText=""
        winRateError={null}
        tradesText="100"
        streakText="5"
        dispatch={vi.fn()}
        disabled={false}
        currencySymbol="$"
        fmt={createFormatter(new Set(), "")}
        t={(key) => text(key)}
        shown
      />,
    );
    expect(document.querySelector(".trade-sim-risk-fact")).toBeNull();
  });
});
