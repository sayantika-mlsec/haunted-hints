// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { setMarket } from "../helpers/set-market";

// Bug A reproduction. Buy 500 and stop 499.99 leave 1R far below the round-trip cost,
// so the Check tab must show the "stop too tight" verdict and no R figure.
// When the stop is too tight, the page shows the verdict and no R figure.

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

const VERDICT = "Stop too tight: costs eat the whole risk";

describe("Bug A: stop too tight", () => {
  it("shows the verdict and no R figure for buy 500 and stop 499.99", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    setMarket("india-stock-delivery");
    edit("trade.field.account", "500000");
    edit("trade.field.buy-price", "500");
    edit("trade.field.stop", "499.99");
    edit("trade.field.target", "550");
    edit("trade.field.shares-override", "");
    edit("trade.field.risk-percent", "1");

    const page = document.body.textContent ?? "";
    // Per share risk 500 - 499.99 = 0.01, so 1R is tiny and the round-trip cost is far above it.
    expect(page).toContain(VERDICT);
    // An R figure such as "33,715 R" or a percent of 1R such as "23,907%".
    // The fixed label "1R" (as in "Price risk (1R)") names the unit. It is not a figure, so it is skipped.
    const R_FIGURE = /(?<![\d.,])(?!1R(?![A-Za-z]))\d[\d,]*(\.\d+)?\s*R(?![A-Za-z])/;
    expect("Reward 33,715 R and 4.5R").toMatch(R_FIGURE);
    expect("Price risk (1R) and 1R is the price risk").not.toMatch(R_FIGURE);
    expect(page).not.toMatch(R_FIGURE);
    expect(page).not.toMatch(/(\d{1,3}(,\d{3})+|\d{4,})(\.\d+)?\s*%/);
    // The R-multiple row (here 4882.04, unlabelled by "R" after the number) is hidden too.
    expect(page).not.toContain(text("trade.output.r-multiple"));
  });

  it("shows no percent tile and no '% of 1R' on the Check card", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    setMarket("india-stock-delivery");
    edit("trade.field.account", "500000");
    edit("trade.field.buy-price", "500");
    edit("trade.field.stop", "499.99");
    edit("trade.field.target", "550");
    edit("trade.field.shares-override", "");
    edit("trade.field.risk-percent", "1");

    // The tiles are mounted, but the cost tile has no percent line.
    expect(document.querySelector(".trade-tile-cost")).not.toBeNull();
    expect(document.querySelector(".trade-tile-percent")).toBeNull();
    const card = document.querySelector(".hh-shell__card");
    expect(card).not.toBeNull();
    expect(card?.textContent).not.toContain("% of 1R");
  });
});
