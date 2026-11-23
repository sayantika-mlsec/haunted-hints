// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import type { Language } from "skeleton";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import { ASSUMPTIONS } from "../../apps/trade-checker/src/assumptions";
import { decimalPlaces } from "../../apps/trade-checker/src/rounding";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

afterEach(() => {
  cleanup();
});

const text = (key: string, language: Language): string => translate(STATIC_CATALOGUES, key, language);

function renderApp(): void {
  render(<TradeApp applyTitle={vi.fn()} />);
}

function switchTo(language: Language): void {
  const button = document.querySelector(`.hh-language button[lang="${language}"]`);
  if (button === null) throw new Error("no language button");
  fireEvent.click(button);
}

const items = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>("li.trade-assumption"));

function rateOf(id: string) {
  const entry = RATE_ENTRIES.find((candidate) => candidate.id === id);
  if (entry === undefined) throw new Error("no rate " + id);
  return entry;
}

describe("Trade_UI assumptions list", () => {
  it("shows every item in ASSUMPTIONS order with its catalogue text", () => {
    renderApp();
    const shown = items();
    expect(shown).toHaveLength(ASSUMPTIONS.length);
    ASSUMPTIONS.forEach((item, index) => {
      expect(shown[index].querySelector(":scope > p")?.textContent).toBe(text(item.key, "en"));
      expect(shown[index].getAttribute("data-kind")).toBe(item.kind);
      expect(shown[index].querySelector(".trade-assumption-kind")?.textContent).toBe(
        text("trade.assumption-kind." + item.kind, "en"),
      );
    });
  });

  it("shows each rate value, unit, status, source and date from the Rate_File", () => {
    renderApp();
    const shown = items();
    let rates = 0;
    ASSUMPTIONS.forEach((item, index) => {
      if (item.kind !== "rate") {
        expect(shown[index].querySelector(".trade-assumption-rate")).toBeNull();
        return;
      }
      rates += 1;
      const entry = rateOf(item.id);
      const row = shown[index];
      expect(row.querySelector(".trade-number")?.textContent).toBe(
        displayNumber(entry.value, decimalPlaces(entry.value)),
      );
      expect(row.querySelector(".trade-assumption-unit")?.textContent).toBe(text("trade.unit." + entry.unit, "en"));
      expect(row.querySelector(".trade-assumption-status")?.textContent).toBe(
        text("trade.rate-status." + entry.status, "en"),
      );
      expect(row.querySelector(".trade-assumption-source")?.textContent).toBe(entry.source);
      expect(row.querySelector(".trade-assumption-date")?.textContent).toBe(entry.verifiedOn);
    });
    expect(rates).toBeGreaterThan(0);
  });

  it("links each non-null URL and shows the no-source text for a null URL", () => {
    renderApp();
    const shown = items();
    let links = 0;
    let missing = 0;
    ASSUMPTIONS.forEach((item, index) => {
      if (item.kind !== "rate") return;
      const entry = rateOf(item.id);
      const anchors = Array.from(shown[index].querySelectorAll("a"));
      if (entry.sourceUrl === null) {
        missing += 1;
        expect(anchors).toHaveLength(0);
        expect(shown[index].querySelector(".trade-assumption-no-source")?.textContent).toBe(
          text("trade.assumption.no-source", "en"),
        );
      } else {
        links += 1;
        expect(anchors.map((a) => a.getAttribute("href"))).toEqual([...entry.sourceUrl]);
      }
    });
    expect(links).toBeGreaterThan(0);
    expect(missing).toBeGreaterThan(0);
  });

  it("shows the same list in Bengali", () => {
    renderApp();
    switchTo("bn");
    const shown = items();
    expect(shown).toHaveLength(ASSUMPTIONS.length);
    ASSUMPTIONS.forEach((item, index) => {
      expect(shown[index].querySelector(":scope > p")?.textContent).toBe(text(item.key, "bn"));
      expect(shown[index].querySelector(".trade-assumption-kind")?.textContent).toBe(
        text("trade.assumption-kind." + item.kind, "bn"),
      );
      if (item.kind === "rate") {
        const entry = rateOf(item.id);
        expect(shown[index].querySelector(".trade-number")?.textContent).toBe(
          displayNumber(entry.value, decimalPlaces(entry.value)),
        );
        expect(shown[index].querySelector(".trade-assumption-unit")?.textContent).toBe(
          text("trade.unit." + entry.unit, "bn"),
        );
        expect(shown[index].querySelector(".trade-assumption-status")?.textContent).toBe(
          text("trade.rate-status." + entry.status, "bn"),
        );
        if (entry.sourceUrl === null) {
          expect(shown[index].querySelector(".trade-assumption-no-source")?.textContent).toBe(
            text("trade.assumption.no-source", "bn"),
          );
        }
      }
    });
  });
});
