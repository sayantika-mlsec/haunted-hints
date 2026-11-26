// Sets the market of the mounted Trade checker by clicking the header toggle and the instrument chips.
import { fireEvent } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import type { Profile } from "../../apps/trade-checker/fees/types";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";

function pressed(group: Element, label: string): HTMLButtonElement {
  // A selected button shows a check mark before its label.
  const found = Array.from(group.querySelectorAll("button")).filter(
    (b) => b.textContent === label || b.textContent === "\u2713 " + label,
  );
  if (found.length !== 1) throw new Error("expected one button named " + label + ", found " + String(found.length));
  return found[0];
}

function groupOf(label: string): Element {
  const found = Array.from(document.querySelectorAll('[role="group"]')).filter((g) => g.getAttribute("aria-label") === label);
  if (found.length !== 1) throw new Error("expected one group named " + label + ", found " + String(found.length));
  return found[0];
}

/** Clicks "US $", or "India ₹" (when India is not chosen yet) and then the Stock or ETF chip. */
export function setMarket(profile: Profile): void;
export function setMarket(profile: Profile, language: Language): void;
export function setMarket(profile: Profile, ...chosen: Language[]): void {
  const language: Language = chosen.length > 0 ? chosen[0] : "en";
  const text = (key: string): string => translate(STATIC_CATALOGUES, key, language);
  const toggle = groupOf(text("trade.market-toggle.label"));
  if (profile === "us-stock-etf") {
    fireEvent.click(pressed(toggle, text("trade.market-toggle.us")));
    return;
  }
  const india = pressed(toggle, text("trade.market-toggle.india"));
  if (india.getAttribute("aria-pressed") !== "true") fireEvent.click(india);
  const chips = groupOf(text("trade.market-toggle.instrument-label"));
  const chip = profile === "india-stock-delivery" ? "trade.market-toggle.stock" : "trade.market-toggle.etf";
  fireEvent.click(pressed(chips, text(chip)));
}
