// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { CURRENCY_KEY } from "../../apps/trade-checker/src/currency";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { SimulatorPanel } from "../../apps/trade-checker/ui/simulator-panel";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 201: the headline is one <p> with two block spans and no final full stop or danda.
// Hand-worked: win rate 0% and 10 trades make every trade a loss, so every run's longest streak is 10 and the median is 10.
//   English: "Longest losing streak in a typical run: 10" / "Trades in each run: 10"
//   Bengali: "সাধারণ রানে সবচেয়ে লম্বা টানা ক্ষতি: 10" / "প্রতি রানে ট্রেড: 10"
afterEach(cleanup);
function draw(language: Language, hidden: readonly string[] = []): void {
  const t = (key: string): string => translate(STATIC_CATALOGUES, key, language);
  const analysis = analyseTrade(toRaw({ ...initialForm(), winRate: "0", touched: true }));
  if (analysis.kind !== "ready") throw new Error("position is not ready");
  render(
    <SimulatorPanel
      analysis={analysis}
      tradesText="10"
      streakText="1"
      seedCounter={0}
      dispatch={vi.fn()}
      disabled={false}
      currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
      fmt={createFormatter(new Set(hidden), t("trade.learn.hidden"))}
      t={t}
    />,
  );
}
const spans = (): string[] => Array.from(document.querySelectorAll(".trade-sim-verdict > span"), (s) => s.textContent ?? "");
describe("Simulate headline (Requirement 201)", () => {
  it("is one paragraph with two spans in English, with no final full stop", () => {
    draw("en");
    expect(document.querySelectorAll("p.trade-sim-verdict")).toHaveLength(1);
    expect(spans()).toEqual(["Longest losing streak in a typical run: 10", "Trades in each run: 10"]);
    expect(document.querySelector(".trade-sim-verdict > br")).toBeNull();
  });
  it("gives the same two lines in Bengali, with no final danda and Western digits", () => {
    draw("bn");
    expect(spans()).toEqual(["সাধারণ রানে সবচেয়ে লম্বা টানা ক্ষতি: 10", "প্রতি রানে ট্রেড: 10"]);
    for (const line of spans()) expect(line).not.toMatch(/[.\u0964]$/);
  });
  it("shows the one Hidden label for a hidden streak and keeps the trades line", () => {
    draw("en", ["10"]);
    const lines = spans();
    expect(lines[0]).toBe("Longest losing streak in a typical run: " + translate(STATIC_CATALOGUES, "trade.learn.hidden", "en"));
    expect(lines[1]).toContain("Trades in each run:");
  });
});
describe("Simulate headline CSS (Requirement 201.4, 203.1)", () => {
  const blocks = cssBlocks(readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url));
  const decls = (selector: string): Map<string, string> => {
    const map = new Map<string, string>();
    for (const b of blocks) {
      if (b.media !== null) continue;
      if (b.selector.split(",").map((s) => s.trim()).includes(selector)) {
        for (const [k, v] of declarationsOf(b.body)) map.set(k, v);
      }
    }
    return map;
  };
  it("keeps line 1 at 1.625rem and weight 600, from the paragraph", () => {
    expect(decls(".trade-sim-verdict").get("font-size")).toBe("1.625rem");
    expect(decls(".trade-sim-verdict").get("font-weight")).toBe("600");
  });
  it("makes both lines block and wrapping, and line 2 smaller (1rem) and normal weight (400)", () => {
    for (const cls of [".trade-sim-verdict-line", ".trade-sim-verdict-trades"]) {
      expect(decls(cls).get("display")).toBe("block");
      expect(decls(cls).get("overflow-wrap")).toBe("anywhere");
    }
    expect(decls(".trade-sim-verdict-trades").get("font-size")).toBe("1rem");
    expect(decls(".trade-sim-verdict-trades").get("font-weight")).toBe("400");
  });
  it("has no overflow: hidden on the card, and the stones wrap", () => {
    // At 360px the card content is about 280px; 4 stones take 4 x 60 + 3 x 6 = 258px, so a fifth wraps.
    expect(decls(".trade-sim-verdict-box").has("overflow")).toBe(false);
    expect(decls(".trade-sim-stones").get("flex-wrap")).toBe("wrap");
  });
});
