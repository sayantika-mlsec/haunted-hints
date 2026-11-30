// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import enJson from "../../apps/trade-checker/i18n/en.json";
import bnJson from "../../apps/trade-checker/i18n/bn.json";
import { TRADE_UI_KEYS } from "../../apps/trade-checker/src/trade-keys";

// The results panel is empty while the position is invalid. It shows one short message on Check and Simulate, not on Learn.
afterEach(() => {
  cleanup();
});

const KEY = "trade.results.invalid";
const MESSAGE = "No results yet. Fix the input that shows an error.";
const message = (): HTMLElement | null => document.querySelector<HTMLElement>(".trade-results-invalid");

function renderInvalid(): void {
  render(<TradeApp applyTitle={vi.fn()} />);
  // An account of 0 is not a positive number, so the analysis kind is "invalid".
  fireEvent.change(screen.getByLabelText("Account size"), { target: { value: "0" } });
}

describe("trade.results.invalid", () => {
  it("is a catalogue key with English text and a Bengali text marked for review", () => {
    expect(TRADE_UI_KEYS).toContain(KEY);
    expect((enJson as Record<string, unknown>)[KEY]).toBe(MESSAGE);
    expect((bnJson as Record<string, unknown>)[KEY]).toEqual({
      text: "এখনও কোনো ফল নেই। যে ইনপুটে ভুল দেখাচ্ছে সেটি ঠিক করুন।",
      review: "needs-review",
    });
    expect(translate(STATIC_CATALOGUES, KEY, "en")).toBe(MESSAGE);
  });

  it("shows the message on the Check tab while the analysis is invalid", () => {
    renderInvalid();
    expect(message()?.textContent).toBe(MESSAGE);
  });

  it("shows the message on the Simulate tab", () => {
    renderInvalid();
    fireEvent.click(screen.getByRole("tab", { name: "Simulate streaks" }));
    expect(message()?.textContent).toBe(MESSAGE);
  });

  it("does not show the message on the Learn tab", () => {
    renderInvalid();
    fireEvent.click(screen.getByRole("tab", { name: "Learn" }));
    expect(message()).toBeNull();
  });

  it("shows no message while the analysis is ready", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    expect(message()).toBeNull();
  });
});