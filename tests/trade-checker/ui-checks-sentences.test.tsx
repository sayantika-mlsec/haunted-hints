// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import type { Language } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { ChecksList } from "../../apps/trade-checker/ui/checks-list";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import type { PositionResult } from "../../apps/trade-checker/src/position";
import { WARNING_IDS } from "../../apps/trade-checker/src/trade-types";
import type { WarningResult } from "../../apps/trade-checker/src/warnings";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";
afterEach(cleanup);
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const text = (key: string, language: Language): string => translate(STATIC_CATALOGUES, key, language);
// Hand-worked example (the position of Requirement 190, India stock, 12 shares, buy 100, stop 96, target 104):
//   position value 12 x 100 = 1200.00 of an account of 2000.00
//   price risk (1R) 12 x (100 - 96) = 48.00
//   price profit 12 x (104 - 100) = 48.00; costs at target 18.06, so profit after costs 29.94 and reward 29.94 / 48 = 0.62
//   costs at stop 17.96
const position = {
  positionValue: 1200,
  priceRisk: 48,
  grossTargetProfit: 48,
  rMultiple: 0.62,
  atTarget: { roundTripTotal: 18.06 },
  atStop: { roundTripTotal: 17.96 },
} as unknown as PositionResult;
const SYMBOL = "\u20b9";
const input = { position, account: 2000, currencySymbol: SYMBOL };
const warnings: readonly WarningResult[] = [
  { id: "risk-of-account", fired: true, observed: 2.4, threshold: 2 },
  { id: "cost-of-target-profit", fired: true, observed: 37.63, threshold: 20 },
  { id: "reward-multiple", fired: true, observed: 0.62, threshold: 2 },
  { id: "size-of-account", fired: true, observed: 60, threshold: 50 },
  { id: "cost-of-risk", fired: true, observed: 37.42, threshold: 25 },
];
const plain = createFormatter(new Set(), "");
function sentence(id: string): string | null {
  return document.querySelector(`.trade-check-${id} > .trade-check-sentence`)?.textContent ?? null;
}
const EXPECTED_EN: Record<string, string> = {
  "size-of-account": `This trade uses ${SYMBOL}1200.00 of your ${SYMBOL}2000.00 account.`,
  "risk-of-account": `At the stop you lose ${SYMBOL}48.00 before costs, from an account of ${SYMBOL}2000.00.`,
  "reward-multiple": "Profit after costs at the target is 0.62 times your 1R.",
  "cost-of-risk": `Costs at the stop are ${SYMBOL}17.96. Your 1R is ${SYMBOL}48.00.`,
  "cost-of-target-profit": `Costs take ${SYMBOL}18.06 of your ${SYMBOL}48.00 price profit.`,
};
const EXPECTED_BN: Record<string, string> = {
  "size-of-account": `এই ট্রেডে আপনার ${SYMBOL}2000.00 অ্যাকাউন্টের ${SYMBOL}1200.00 লাগছে।`,
  "risk-of-account": `স্টপে বিক্রি করলে ${SYMBOL}2000.00 অ্যাকাউন্টে খরচের আগে ${SYMBOL}48.00 ক্ষতি হয়।`,
  "reward-multiple": "টার্গেটে খরচের পরে লাভ আপনার 1R-এর 0.62 গুণ।",
  "cost-of-risk": `স্টপে বিক্রি করলে খরচ ${SYMBOL}17.96। আপনার 1R হলো ${SYMBOL}48.00।`,
  "cost-of-target-profit": `${SYMBOL}48.00 দামের লাভ থেকে ${SYMBOL}18.06 খরচে চলে যায়।`,
};
describe("Checks panel sentences (Requirement 192.3, 192.4, 192.9)", () => {
  for (const language of ["en", "bn"] as const) {
    it(`writes each sentence with the example numbers (${language})`, () => {
      const t = (key: string): string => text(key, language);
      render(<ChecksList warnings={warnings} fmt={plain} t={t} sentences={input} />);
      const expected = language === "en" ? EXPECTED_EN : EXPECTED_BN;
      for (const id of WARNING_IDS) expect(sentence(id), id).toBe(expected[id]);
    });
    it(`labels the columns and the limits (${language})`, () => {
      const t = (key: string): string => text(key, language);
      render(<ChecksList warnings={warnings} fmt={plain} t={t} sentences={input} />);
      expect(document.querySelector(".trade-checks-head-yours")?.textContent).toBe(text("trade.checks.yours", language));
      expect(document.querySelector(".trade-checks-head-limit")?.textContent).toBe(text("trade.checks.limit", language));
      const limit = (id: string): string => document.querySelector(`.trade-check-${id} > .trade-check-limit`)?.textContent ?? "";
      expect(limit("size-of-account")).toBe(`${text("trade.checks.at-most", language)} 50.00%`);
      expect(limit("reward-multiple")).toBe(`${text("trade.checks.at-least", language)} 2.00R`);
    });
  }
  it("leaves out the whole sentence when one of its numbers is hidden, and keeps the others", () => {
    const t = (key: string): string => text(key, "en");
    const hiddenFmt = createFormatter(new Set([displayNumber(48, 2)]), t("trade.learn.hidden"));
    render(<ChecksList warnings={warnings} fmt={hiddenFmt} t={t} sentences={input} />);
    // 48.00 is the loss at stop, the 1R and the price profit: three sentences have it.
    expect(sentence("risk-of-account")).toBeNull();
    expect(sentence("cost-of-risk")).toBeNull();
    expect(sentence("cost-of-target-profit")).toBeNull();
    expect(sentence("size-of-account")).toBe(EXPECTED_EN["size-of-account"]);
    expect(sentence("reward-multiple")).toBe(EXPECTED_EN["reward-multiple"]);
    expect(document.body.textContent).not.toContain("48.00");
  });
  it("shows the Hidden label in the Yours column of a hidden value", () => {
    const t = (key: string): string => text(key, "en");
    const hiddenFmt = createFormatter(new Set([displayNumber(60, 2)]), t("trade.learn.hidden"));
    render(<ChecksList warnings={warnings} fmt={hiddenFmt} t={t} sentences={input} />);
    expect(document.querySelector(".trade-check-size-of-account > .trade-check-value")?.textContent).toBe(t("trade.learn.hidden"));
  });
  it("shows no 1R row and no 1R sentence while the stop is too tight", () => {
    const t = (key: string): string => text(key, "en");
    render(<ChecksList warnings={warnings} fmt={plain} t={t} sentences={input} stopTooTight />);
    expect(document.querySelector(".trade-check-reward-multiple")).toBeNull();
    expect(document.querySelector(".trade-check-cost-of-risk")).toBeNull();
    expect(sentence("size-of-account")).toBe(EXPECTED_EN["size-of-account"]);
    expect(document.body.textContent).not.toContain("1R");
  });
  it("shows no sentence when no position is given", () => {
    const t = (key: string): string => text(key, "en");
    render(<ChecksList warnings={warnings} fmt={plain} t={t} />);
    expect(document.querySelectorAll(".trade-check-sentence")).toHaveLength(0);
  });
});
describe("Checks panel column labels (Requirement 192.1, 192.6)", () => {
  it("puts the labels outside the list, in one grid with it, and not in an li", () => {
    const t = (key: string): string => text(key, "en");
    render(<ChecksList warnings={warnings} fmt={plain} t={t} />);
    const head = document.querySelector(".trade-checks-head");
    expect(head).not.toBeNull();
    expect(head?.closest("ul")).toBeNull();
    expect(head?.closest("li")).toBeNull();
    const rows = document.querySelector("ul.trade-checks-rows");
    expect(rows).not.toBeNull();
    expect(Array.from(rows?.children ?? []).every((child) => child.tagName === "LI")).toBe(true);
    // Both are children of the one grid element.
    expect(head?.parentElement).toBe(rows?.parentElement);
    expect(head?.parentElement?.className).toBe("trade-checks-list");
  });
  const block = (selector: string): Map<string, string> => {
    const found = cssBlocks(css).filter((b) => b.media === null && b.selector === selector);
    expect(found.length, selector).toBe(1);
    return new Map(declarationsOf(found[0].body));
  };
  it("lines the labels up over their columns by subgrid: Yours in track 3, Limit in track 4", () => {
    expect(block(".trade-checks-list").get("display")).toBe("grid");
    expect(block(".trade-checks-head").get("grid-template-columns")).toBe("subgrid");
    expect(block(".trade-checks-head").get("grid-column")).toBe("1 / -1");
    expect(block(".trade-checks-rows").get("grid-template-columns")).toBe("subgrid");
    expect(block(".trade-checks-head > .trade-checks-head-yours").get("grid-column")).toBe("3");
    expect(block(".trade-checks-head > .trade-checks-head-limit").get("grid-column")).toBe("4");
    expect(block(".trade-check > .trade-check-value").get("grid-column")).toBe("3");
    expect(block(".trade-check > .trade-check-limit").get("grid-column")).toBe("4");
  });
  it("keeps value and limit on one line, and lets the name and the sentence wrap, so nothing scrolls sideways at 360px", () => {
    expect(block(".trade-check > .trade-check-value").get("white-space")).toBe("nowrap");
    expect(block(".trade-check > .trade-check-limit").get("white-space")).toBe("nowrap");
    expect(block(".trade-check > .trade-check-name").get("min-width")).toBe("0");
    expect(block(".trade-check > .trade-check-name").get("overflow-wrap")).toBe("anywhere");
    expect(block(".trade-check > .trade-check-sentence").get("overflow-wrap")).toBe("anywhere");
    expect(block(".trade-check > .trade-check-sentence").get("min-width")).toBe("0");
    expect(block(".trade-checks-list").get("min-width")).toBe("0");
    expect(block(".trade-check > .trade-check-sentence").get("grid-column")).toBe("2 / -1");
  });
});
