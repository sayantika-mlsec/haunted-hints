// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { costPercentOfR, Tiles } from "../../apps/trade-checker/ui/tiles";
import type { PositionResult } from "../../apps/trade-checker/src/position";

afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
// The real display formatter. The hidden set holds every text the tiles can show, so all of them are hidden.
const fmt = createFormatter(new Set(), "");
const hiddenFmt = createFormatter(new Set([displayNumber(8, 0), displayNumber(4000, 2), displayNumber(400, 2), displayNumber(20, 2), displayNumber(5, 1), displayNumber(500.5, 2), displayNumber(0.5, 2)]), t("trade.learn.hidden"));

// Only the fields the tiles read are filled in.
const position = {
  shares: 8,
  positionValue: 4000,
  priceRisk: 400,
  atStop: { roundTripTotal: 20 },
} as unknown as PositionResult;

describe("costPercentOfR", () => {
  it("is the stop cost divided by 1R, times 100", () => {
    // Cost 20, 1R 400: 20 / 400 = 0.05, and 0.05 x 100 = 5 percent.
    expect(costPercentOfR(20, 400)).toBeCloseTo(5, 12);
  });
});

describe("Tiles", () => {
  it("shows the four tiles with the stop label and the percent of 1R", () => {
    render(
      <Tiles
        position={position}
        breakEven={{ status: "found", price: 500.5, cents: 50050n }}
        buyPrice={500}
        currencySymbol="$"
        fmt={fmt}
        t={t}
      />,
    );
    expect(document.querySelectorAll("li.trade-tile")).toHaveLength(4);
    const cost = document.querySelector(".trade-tile-cost")?.textContent ?? "";
    expect(cost).toContain(t("trade.tile.at-stop"));
    expect(cost).toContain("20.00");
    expect(cost).toContain("5.0% of 1R");
    // Break-even 500.50 minus buy 500 is 0.50 over the buy price.
    expect(document.querySelector(".trade-tile-break-even")?.textContent).toContain("$0.50");
  });

  it("leaves out the percent when the stop is too tight", () => {
    render(
      <Tiles
        position={position}
        breakEven={{ status: "not-found" }}
        buyPrice={500}
        currencySymbol="$"
        fmt={fmt}
        stopTooTight
        t={t}
      />,
    );
    expect(document.querySelector(".trade-tile-percent")).toBeNull();
    expect(document.body.textContent).not.toContain("% of 1R");
  });

  it("writes no currency symbol while the answer is hidden", () => {
    render(
      <Tiles
        position={position}
        breakEven={{ status: "found", price: 500.5, cents: 50050n }}
        buyPrice={500}
        currencySymbol="$"
        fmt={hiddenFmt}
        t={t}
      />,
    );
    expect(document.body.textContent).not.toContain("$");
  });

  it("shows the placeholder alone, with no percent sign or 'of 1R', when the percent is hidden", () => {
    render(
      <Tiles
        position={position}
        breakEven={{ status: "found", price: 500.5, cents: 50050n }}
        buyPrice={500}
        currencySymbol="$"
        fmt={hiddenFmt}
        t={t}
      />,
    );
    // The stop cost 20 over 1R 400 is 5.0 percent, and "5.0" is in the hidden set.
    const percent = document.querySelector(".trade-tile-percent")?.textContent ?? "";
    expect(percent).toBe(t("trade.learn.hidden"));
    expect(percent).not.toContain("%");
    expect(percent).not.toContain("of 1R");
  });

  it("shows the hidden break-even distance alone, with no 'over the buy price'", () => {
    render(
      <Tiles
        position={position}
        breakEven={{ status: "found", price: 500.5, cents: 50050n }}
        buyPrice={500}
        currencySymbol="$"
        fmt={hiddenFmt}
        t={t}
      />,
    );
    const note = document.querySelector(".trade-tile-break-even .trade-tile-note")?.textContent ?? "";
    expect(note).toBe(t("trade.learn.hidden"));
    expect(note).not.toContain(t("trade.tile.over-buy"));
  });
});
