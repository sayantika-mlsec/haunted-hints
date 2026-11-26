// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import { ASSUMPTIONS } from "../../apps/trade-checker/src/assumptions";
import { WARNING_IDS } from "../../apps/trade-checker/src/trade-types";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

afterEach(() => {
  cleanup();
});

const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

function detailsButton(label: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).filter((b) => b.textContent === label);
  expect(found).toHaveLength(1);
  return found[0];
}

describe("Trade_UI details buttons", () => {
  it.each([
    ["trade.details.warning-limits", WARNING_IDS.length, ".trade-thresholds, #trade-thresholds-title"],
    ["trade.details.assumptions", ASSUMPTIONS.length, "li.trade-assumption"],
  ])("%s: count from the data, closed on load, opens and closes its block", (key, count, inside) => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const label = text(key).replace("{count}", String(count));
    const button = detailsButton(label);
    const block = document.getElementById(button.getAttribute("aria-controls") ?? "");
    expect(block).not.toBeNull();
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(block?.hidden).toBe(true);
    // The content is in the document while closed.
    expect(block?.querySelector(inside)).not.toBeNull();
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(block?.hidden).toBe(false);
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(block?.hidden).toBe(true);
  });

  it("shows the stop and target hints from the helpers", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    // Starting example: buy 100, stop 96, target 104.
    // Stop: (100 - 96) / 100 * 100 = 4%. Target: (104 - 100) / (100 - 96) = 1R.
    const hints = Array.from(document.querySelectorAll(".trade-field-hint")).map((p) => p.textContent);
    expect(hints).toEqual(["4.00% below the buy price", "1.00R above the buy price"]);
  });
});
