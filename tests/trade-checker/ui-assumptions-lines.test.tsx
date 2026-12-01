// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import { ASSUMPTIONS } from "../../apps/trade-checker/src/assumptions";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
afterEach(() => {
  cleanup();
});
const text = (key: string, language: Language): string => translate(STATIC_CATALOGUES, key, language);
function rowOf(id: string): HTMLElement {
  const index = ASSUMPTIONS.findIndex((item) => item.id === id);
  const row = document.querySelectorAll<HTMLElement>("li.trade-assumption")[index];
  if (row === undefined) throw new Error("no row " + id);
  return row;
}
function lines(id: string): HTMLElement[] {
  return Array.from(rowOf(id).querySelectorAll<HTMLElement>(".trade-assumption-line"));
}
function setup(language: Language): void {
  render(<TradeApp applyTitle={vi.fn()} />);
  if (language === "bn") {
    const button = document.querySelector(`.hh-language button[lang="bn"]`);
    if (button === null) throw new Error("no language button");
    fireEvent.click(button);
  }
}
const LABELS = [
  "trade.assumption.label.rate",
  "trade.assumption.label.status",
  "trade.assumption.label.source",
  "trade.assumption.label.date",
];
const RELATED = [
  "us-stock-etf.sell.sec-fee-min",
  "india-etf-delivery.buy.stamp-duty",
  "us-stock-etf.sell.finra-taf-min",
];
describe("assumptions list labelled lines", () => {
  for (const language of ["en", "bn"] as const) {
    it(`shows five labelled lines for every rate (${language})`, () => {
      setup(language);
      for (const item of ASSUMPTIONS) {
        if (item.kind !== "rate") continue;
        const shown = lines(item.id);
        expect(shown).toHaveLength(5);
        LABELS.forEach((key, index) => {
          expect(shown[index].querySelector("dt")?.textContent).toBe(text(key, language));
        });
      }
    });
    it(`labels the three related-page rates as related (${language})`, () => {
      setup(language);
      for (const id of RELATED) {
        const page = lines(id)[4];
        expect(page.querySelector("dt")?.textContent).toBe(text("trade.assumption.related-page", language));
        expect(page.querySelectorAll("a").length).toBeGreaterThan(0);
      }
    });
    it(`labels a source-page rate as Web page (${language})`, () => {
      setup(language);
      const page = lines("us-stock-etf.sell.finra-taf")[4];
      expect(page.querySelector("dt")?.textContent).toBe(text("trade.assumption.label.page", language));
      const entry = RATE_ENTRIES.find((candidate) => candidate.id === "us-stock-etf.sell.finra-taf");
      expect(page.querySelectorAll("a")).toHaveLength(entry?.sourceUrl?.length ?? -1);
    });
    it(`shows the no-source text for a rate with no link (${language})`, () => {
      setup(language);
      const page = lines("us-stock-etf.buy.commission")[4];
      expect(page.querySelector("dt")?.textContent).toBe(text("trade.assumption.label.page", language));
      expect(page.querySelector("dd")?.textContent).toBe(text("trade.assumption.no-source", language));
      expect(page.querySelectorAll("a")).toHaveLength(0);
    });
  }
  it("keeps the rule items without lines", () => {
    setup("en");
    expect(rowOf("us-sec-fee-rounding").querySelector(".trade-assumption-line")).toBeNull();
  });
});
