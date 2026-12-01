import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Catalogue, CatalogueEntry, Catalogues } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import { buildRunEntries, runValues, type ReadyAnalysis } from "../../apps/trade-checker/src/learn/run-entries";
import { runKey, templateKey } from "../../apps/trade-checker/src/learn/keys";
import { DEFAULT_SETTINGS } from "../../apps/trade-checker/src/settings";
import type { Profile } from "../../apps/trade-checker/fees/types";

const RUPEE = "\u20B9";
const DANDA = "\u0964";

function load(name: string): Catalogue {
  const url = new URL(`../../apps/trade-checker/i18n/${name}.json`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), "utf8")) as Catalogue;
}
const TEMPLATES: Catalogues = { en: load("en"), bn: load("bn") };
function textOf(entry: CatalogueEntry | undefined): string {
  if (entry === undefined) throw new Error("missing entry");
  return typeof entry === "string" ? entry : entry.text;
}

function ready(profile: Profile, buyPrice: number, stop: number, target: number): ReadyAnalysis {
  const a = analyseTrade({
    profile,
    account: 500000,
    buyPrice,
    stop,
    target,
    settings: DEFAULT_SETTINGS,
    riskPercent: DEFAULT_RISK_PERCENT,
    thresholds: DEFAULT_THRESHOLDS,
    sharesOverride: 100,
    winRate: null,
  });
  if (a.kind !== "ready") throw new Error("expected ready");
  return a;
}

describe("money values with a symbol", () => {
  const india = ready("india-stock-delivery", 1000, 950, 1100);
  const us = ready("us-stock-etf", 48, 45, 60);
  it("puts the symbol first on money and none on shares or percentages", () => {
    // 100 shares x (1000 - 950) = 5000.00 price risk. sell-rate is a percentage.
    const v = runValues(india, RUPEE);
    expect(v["buy"]).toBe(`${RUPEE}1000.00`);
    expect(v["price-risk"]).toBe(`${RUPEE}5000.00`);
    expect(v["shares"]).toBe("100");
    expect(v["sell-rate"]).toBe(runValues(india)["sell-rate"]);
    expect(v["risk-percent"]).toBe(runValues(india)["risk-percent"]);
  });
  it("uses the dollar sign for the US profile", () => {
    // 100 shares x (48 - 45) = 300.00
    expect(runValues(us, "$")["price-risk"]).toBe("$300.00");
  });
  it("puts the minus before the symbol", () => {
    // Target 1000.5: gross 100 x 0.5 = 50.00, below the round-trip cost, so net is negative.
    const loss = ready("india-stock-delivery", 1000, 950, 1000.5);
    const plain = runValues(loss)["net"]!;
    expect(plain.startsWith("-")).toBe(true);
    expect(runValues(loss, RUPEE)["net"]).toBe(`-${RUPEE}${plain.slice(1)}`);
  });
});

describe("hint 3 and solution lines in the real catalogues", () => {
  const india = ready("india-stock-delivery", 1000, 950, 1100);
  const us = ready("us-stock-etf", 48, 45, 60);
  const indiaOut = buildRunEntries(india, TEMPLATES);
  const usOut = buildRunEntries(us, TEMPLATES);
  it("shows the symbol first inside the calculation, in both languages", () => {
    // Price risk = 100 x (1000.00 - 950.00) = 5000.00
    expect(textOf(indiaOut.en[runKey("price-risk", "hint3")])).toContain(`100 \u00D7 (${RUPEE}1000.00 \u2212 ${RUPEE}950.00)`);
    expect(textOf(indiaOut.bn[runKey("price-risk", "hint3")])).toContain(`100 \u00D7 (${RUPEE}1000.00 \u2212 ${RUPEE}950.00)`);
    expect(textOf(usOut.en[runKey("price-risk", "solution")])).toContain("100 \u00D7 ($48.00 \u2212 $45.00) = $300.00");
  });
  it("removes the final mark after a number", () => {
    for (const out of [indiaOut, usOut]) {
      for (const step of ["price-risk", "net-target-profit", "break-even"] as const) {
        expect(textOf(out.en[runKey(step, "solution")])).toMatch(/\d$/);
        expect(textOf(out.bn[runKey(step, "solution")])).toMatch(/\d$/);
      }
    }
  });
  it("keeps the final mark after a word", () => {
    expect(textOf(indiaOut.en[runKey("shares", "solution")])).toMatch(/shares\.$/);
    expect(textOf(indiaOut.bn[runKey("shares", "solution")]).endsWith(DANDA)).toBe(true);
  });
  it("gives no symbol to share counts or percentages", () => {
    const solution = textOf(indiaOut.en[runKey("shares", "solution")]);
    expect(solution).not.toContain(RUPEE);
    expect(textOf(indiaOut.en[runKey("break-even", "hint3")])).toMatch(/\d+\.\d+% of the sale value/);
  });
  it("shows money with the symbol first in the mistake explanations, in both languages and both currencies", () => {
    // Cost at the stop for 100 shares, India stock, is a money value: the reason names it with the symbol first.
    const cost = runValues(india, RUPEE)["cost-at-stop"]!;
    expect(cost.startsWith(RUPEE)).toBe(true);
    expect(textOf(indiaOut.en[runKey("price-risk", "misc.costs-in-1r.reason")])).toContain(`the stop, ${cost}.`);
    expect(textOf(indiaOut.bn[runKey("price-risk", "misc.costs-in-1r.reason")])).toContain(cost);
    // {loss-per-share} opens this reason: 1000.00 - 950.00 = 50.00 for India, 48.00 - 45.00 = 3.00 for US.
    expect(textOf(indiaOut.en[runKey("price-risk", "misc.one-share-only.reason")])).toMatch(new RegExp(`^${RUPEE}50\\.00 is the loss`));
    expect(textOf(usOut.en[runKey("price-risk", "misc.one-share-only.reason")])).toMatch(/^\$3\.00 is the loss/);
    // Share counts in a reason stay plain: "100 shares".
    expect(textOf(indiaOut.en[runKey("price-risk", "misc.one-share-only.reason")])).toContain("holds 100 shares");
  });
  it("removes the final mark of a mistake explanation only when it ends in a number", () => {
    const templates: Catalogues = {
      en: { ...TEMPLATES.en, [templateKey("price-risk", "misc.costs-in-1r.reason")]: "The cost was {cost-at-stop}." },
      bn: { ...TEMPLATES.bn, [templateKey("price-risk", "misc.costs-in-1r.reason")]: "খরচ ছিল {cost-at-stop}।" },
    };
    const out = buildRunEntries(india, templates);
    const cost = runValues(india, RUPEE)["cost-at-stop"]!;
    expect(textOf(out.en[runKey("price-risk", "misc.costs-in-1r.reason")])).toBe(`The cost was ${cost}`);
    expect(textOf(out.bn[runKey("price-risk", "misc.costs-in-1r.reason")])).toBe(`খরচ ছিল ${cost}`);
    // The real reasons end in words, so each keeps its mark.
    expect(textOf(indiaOut.en[runKey("price-risk", "misc.costs-in-1r.reason")])).toMatch(/\.$/);
    expect(textOf(indiaOut.bn[runKey("price-risk", "misc.costs-in-1r.reason")])).toMatch(/\u0964$/);
  });
});
