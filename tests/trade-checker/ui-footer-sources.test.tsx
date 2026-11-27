// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import type { Profile } from "../../apps/trade-checker/fees/types";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { SimFooter } from "../../apps/trade-checker/ui/sim-footer";
import { notesFor, sourcesFor, TradeFooter } from "../../apps/trade-checker/ui/trade-footer";

afterEach(() => {
  cleanup();
});

const LANGUAGES: readonly Language[] = ["en", "bn"];
const INDIA: readonly Profile[] = ["india-stock-delivery", "india-etf-delivery"];

const count = (haystack: string, needle: string): number => haystack.split(needle).length - 1;

/** The sources line is the first paragraph of each footer. */
function sourcesLine(footer: "check" | "simulate", profile: Profile, language: Language): string {
  const t = (key: string): string => translate(STATIC_CATALOGUES, key, language);
  const view =
    footer === "check" ? (
      <TradeFooter profile={profile} shown={true} t={t} />
    ) : (
      <SimFooter profile={profile} shown={true} t={t} />
    );
  const { container } = render(view);
  const line = container.querySelector("p")?.textContent ?? "";
  cleanup();
  return line;
}

describe("footer charge sources, each organisation once", () => {
  it("turns the source strings into organisation names", () => {
    // Hand-worked. India stock rates carry the strings "Zerodha", "NSE and Zerodha", "NSE".
    //   "Zerodha" -> Zerodha; "NSE and Zerodha" -> NSE, Zerodha; "NSE" -> NSE.
    //   First appearance order: Zerodha, NSE. Repeats removed.
    // India ETF also has "NSE (equity delivery stamp duty)": bracket dropped -> NSE, already listed.
    // US: "SEC", "FINRA" unchanged.
    expect(sourcesFor("india-stock-delivery")).toEqual(["Zerodha", "NSE"]);
    expect(sourcesFor("india-etf-delivery")).toEqual(["Zerodha", "NSE"]);
    expect(sourcesFor("us-stock-etf")).toEqual(["SEC", "FINRA"]);
  });

  it("keeps the model note of the US profile", () => {
    expect(notesFor("us-stock-etf")).toEqual(["Generic commission-free broker model"]);
    expect(notesFor("india-stock-delivery")).toEqual([]);
    expect(notesFor("india-etf-delivery")).toEqual([]);
  });

  for (const footer of ["check", "simulate"] as const) {
    for (const language of LANGUAGES) {
      for (const profile of INDIA) {
        it(`names Zerodha and NSE once on the ${footer} footer, ${profile}, ${language}`, () => {
          // Hand-worked: linked sources Zerodha and NSE -> English line "Charge sources: Zerodha, NSE."
          // The count of "Zerodha" in that line is 1 and the count of "NSE" is 1.
          const line = sourcesLine(footer, profile, language);
          const expected = translate(STATIC_CATALOGUES, "trade.footer.sources", language).replace("{sources}", "Zerodha, NSE");
          expect(line).toBe(expected);
          if (language === "en") expect(line).toBe("Charge sources: Zerodha, NSE.");
          expect(count(line, "Zerodha")).toBe(1);
          expect(count(line, "NSE")).toBe(1);
          expect(line).not.toContain("NSE and Zerodha");
          expect(line).not.toContain("(");
        });
      }

      it(`keeps SEC and FINRA once on the ${footer} footer, US, ${language}`, () => {
        const line = sourcesLine(footer, "us-stock-etf", language);
        expect(count(line, "SEC")).toBe(1);
        expect(count(line, "FINRA")).toBe(1);
        expect(line).not.toContain("(");
        expect(line).not.toContain(" and ");
      });
    }
  }
});
