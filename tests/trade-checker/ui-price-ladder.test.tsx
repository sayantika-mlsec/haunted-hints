// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { PriceLadder } from "../../apps/trade-checker/ui/price-ladder";
import type { PositionResult } from "../../apps/trade-checker/src/position";

afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const fmt = createFormatter(new Set(), "");
const hiddenFmt = createFormatter(new Set([displayNumber(500, 2), displayNumber(1200, 2), displayNumber(420, 2)]), t("trade.learn.hidden"));

// Hand-worked example: buy 500, target 650, stop 480, break-even 500.50.
// Net profit at the target is 1200 and the net loss at the stop is 420 (taken from the position result).
// Price order, highest first: target 650, break-even 500.50, buy 500, stop 480.
const position = { netTargetProfit: 1200, netStopLoss: 420 } as unknown as PositionResult;
const found = { status: "found", price: 500.5, cents: 50050n } as const;

function names(): string[] {
  // The price rungs only. The result lines have their own class.
  return Array.from(document.querySelectorAll(".trade-ladder-rung > .trade-ladder-name"), (n) => n.textContent ?? "");
}

describe("PriceLadder", () => {
  it("lists target, break-even, buy and stop in price order with the result after costs", () => {
    render(<PriceLadder position={position} breakEven={found} buyPrice={500} target={650} stop={480} currencySymbol="$" fmt={fmt} t={t} />);
    expect(names()).toEqual([t("trade.ladder.target"), t("trade.ladder.break-even"), t("trade.ladder.buy"), t("trade.ladder.stop")]);
    const text = document.body.textContent ?? "";
    expect(text).toContain("$1200.00");
    expect(text).toContain("$420.00");
    expect(text).toContain("$500.50");
  });

  it("shows the break-even price with no result line", () => {
    render(<PriceLadder position={position} breakEven={found} buyPrice={500} target={650} stop={480} currencySymbol="$" fmt={fmt} t={t} />);
    const rung = document.querySelector(".trade-ladder-break-even");
    expect(rung?.textContent).toContain("$500.50");
    expect(rung?.querySelector(".trade-ladder-result-rung")).toBeNull();
    expect(document.querySelectorAll(".trade-ladder-result-rung")).toHaveLength(2);
  });

  it("leaves out the break-even rung when none was found", () => {
    render(<PriceLadder position={position} breakEven={{ status: "not-found" }} buyPrice={500} target={650} stop={480} currencySymbol="$" fmt={fmt} t={t} />);
    expect(names()).toEqual([t("trade.ladder.target"), t("trade.ladder.buy"), t("trade.ladder.stop")]);
  });

  it("writes no currency symbol before a hidden value", () => {
    // Buy 500.00, profit 1200.00 and loss 420.00 are hidden; target 650.00, stop 480.00 and break-even 500.50 are not.
    render(<PriceLadder position={position} breakEven={found} buyPrice={500} target={650} stop={480} currencySymbol="$" fmt={hiddenFmt} t={t} />);
    const hidden = t("trade.learn.hidden");
    const buy = document.querySelector(".trade-ladder-buy")?.textContent ?? "";
    expect(buy).toContain(hidden);
    expect(buy).not.toContain("$");
    const loss = document.querySelector(".trade-ladder-stop-result")?.textContent ?? "";
    expect(loss).toContain(hidden);
    expect(loss).not.toContain("$");
    expect(document.querySelector(".trade-ladder-target")?.textContent).toContain("$650.00");
  });
});
