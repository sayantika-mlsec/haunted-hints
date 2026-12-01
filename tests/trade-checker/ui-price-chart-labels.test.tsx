// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { PriceChart } from "../../apps/trade-checker/ui/price-chart";
import { LABEL_TWO_LINE_HEIGHT, VIEW_HEIGHT, layoutChart } from "../../apps/trade-checker/ui/price-chart-layout";
import type { PositionResult } from "../../apps/trade-checker/src/position";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 197: the target and stop labels are two lines, line 1 "Sell at ... {price}", line 2 the result after costs.
// Hand-worked example: target 104, stop 96, buy 100, break-even 101.51. Net result at the target 29.94 (a profit),
// netStopLoss 65.96 (an unsigned loss figure, so the stop result is -65.96, a loss), R = 0.62.
//   English target:  "Sell at target ₹104.00" / "Profit after costs ₹29.94 (0.62R)"
//   English stop:    "Sell at stop ₹96.00" / "Loss after costs ₹65.96"
//   Bengali target:  "টার্গেটে বিক্রির দাম ₹104.00" / "খরচের পরে লাভ ₹29.94 (0.62R)"
//   Bengali stop:    "স্টপে বিক্রির দাম ₹96.00" / "খরচের পরে ক্ষতি ₹65.96"
// A target below the break-even gives a negative result: netTargetProfit -4.50 reads "Loss after costs ₹4.50", no sign.
afterEach(() => {
  cleanup();
});
const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const tBn = (key: string): string => translate(STATIC_CATALOGUES, key, "bn");
const fmt = createFormatter(new Set(), "");
const SYMBOL = "₹";
const found = { status: "found", price: 101.51, cents: 10151n } as const;
function position(over: Partial<Record<"netTargetProfit" | "netStopLoss" | "rMultiple", number>> = {}): PositionResult {
  return { netTargetProfit: 29.94, netStopLoss: 65.96, rMultiple: 0.62, ...over } as unknown as PositionResult;
}
function renderChart(over: Partial<Parameters<typeof PriceChart>[0]> = {}): void {
  render(
    <PriceChart
      position={position()}
      breakEven={found}
      buyPrice={100}
      target={104}
      stop={96}
      currencySymbol={SYMBOL}
      fmt={fmt}
      t={t}
      {...over}
    />,
  );
}
const tspans = (cls: string): Element[] => Array.from(document.querySelectorAll(`.${cls} tspan`));
const texts = (cls: string): string[] => tspans(cls).map((n) => n.textContent ?? "");
describe("price chart target and stop labels (Requirement 197)", () => {
  it("writes two lines for the target and the stop in English", () => {
    renderChart();
    expect(texts("trade-chart-label-target")).toEqual(["Sell at target ₹104.00", "Profit after costs ₹29.94 (0.62R)"]);
    expect(texts("trade-chart-label-stop")).toEqual(["Sell at stop ₹96.00", "Loss after costs ₹65.96"]);
  });
  it("writes the same two lines in Bengali", () => {
    renderChart({ t: tBn });
    expect(texts("trade-chart-label-target")).toEqual(["টার্গেটে বিক্রির দাম ₹104.00", "খরচের পরে লাভ ₹29.94 (0.62R)"]);
    expect(texts("trade-chart-label-stop")).toEqual(["স্টপে বিক্রির দাম ₹96.00", "খরচের পরে ক্ষতি ₹65.96"]);
  });
  it("chooses Loss for a negative target result and Profit for a negative stop figure, with no sign", () => {
    renderChart({ position: position({ netTargetProfit: -4.5, netStopLoss: -3 }) });
    expect(texts("trade-chart-label-target")[1]).toBe("Loss after costs ₹4.50 (0.62R)");
    expect(texts("trade-chart-label-stop")[1]).toBe("Profit after costs ₹3.00");
    expect(document.body.textContent).not.toMatch(/[+\u2212]/);
  });
  it("leaves out the R figure while the stop is too tight", () => {
    renderChart({ stopTooTight: true });
    expect(texts("trade-chart-label-target")[1]).toBe("Profit after costs ₹29.94");
  });
  it("uses no dot separator in any label, in either language", () => {
    for (const translateKey of [t, tBn]) {
      cleanup();
      renderChart({ t: translateKey });
      const all = Array.from(document.querySelectorAll("svg text"), (n) => n.textContent ?? "").join(" ");
      expect(all).not.toContain("·");
    }
  });
  it("marks a loss line red and a profit line green", () => {
    renderChart();
    expect(tspans("trade-chart-label-target")[1]?.getAttribute("class")).toContain("trade-chart-result-profit");
    expect(tspans("trade-chart-label-stop")[1]?.getAttribute("class")).toContain("trade-chart-result-loss");
    expect(tspans("trade-chart-label-target")[0]?.getAttribute("class")).toBeNull();
    expect(tspans("trade-chart-label-stop")[0]?.getAttribute("class")).toBeNull();
  });
  it("draws nothing while a figure is hidden", () => {
    const hidden = createFormatter(new Set([displayNumber(29.94, 2)]), t("trade.learn.hidden"));
    renderChart({ fmt: hidden });
    expect(document.querySelector("svg")).toBeNull();
    expect(document.querySelector("p.trade-chart-hidden")?.textContent).toBe(t("trade.learn.hidden"));
  });
  it("keeps the list button and its text", () => {
    renderChart();
    expect(document.querySelector(".trade-details-button")?.textContent).toContain("Price levels as a list");
  });
});
describe("price chart label fit (Requirement 197.6)", () => {
  // fmt gives no thousands comma. "Profit after costs ₹2994000.00 (2.10R)" is 19 + 11 + 8 = 38 characters, 38 x 7.5 = 285 units.
  // That is above 248 and at most 248 x 14 / 12 = 289.3, so the small class (size 12) is used.
  it("sets a smaller size on a line that is too wide and none on a line that fits", () => {
    renderChart({ position: position({ netTargetProfit: 2994000, rMultiple: 2.1 }), target: 104 });
    const line2 = tspans("trade-chart-label-target")[1];
    expect(line2?.textContent).toBe("Profit after costs ₹2994000.00 (2.10R)");
    expect(line2?.getAttribute("class")).toContain("trade-chart-fit-small");
    expect(tspans("trade-chart-label-target")[0]?.getAttribute("class")).toBeNull();
    expect(line2?.getAttribute("textLength")).toBeNull();
  });
  it("fits a line that is too wide at every size with textLength", () => {
    // "Profit after costs ₹29940000000000000.00 (2.10R)" is 19 + 21 + 8 = 48 characters, 360 units, above 347.2.
    renderChart({ position: position({ netTargetProfit: 29940000000000000, rMultiple: 2.1 }) });
    const line2 = tspans("trade-chart-label-target")[1];
    expect(line2?.getAttribute("textLength")).toBe("248");
    expect(line2?.getAttribute("lengthAdjust")).toBe("spacingAndGlyphs");
  });
  it("keeps two close two-line labels apart and inside the drawing", () => {
    // Target 105, buy 100, stop 95 with a break-even at 100.4: both sell labels are two lines, 34 high.
    const layout = layoutChart({
      target: 105,
      stop: 95,
      buy: 100,
      breakEven: 100.4,
      hasBreakEven: true,
      lines: { target: 2, breakEven: 1, buy: 1, stop: 2 },
    });
    expect(layout).not.toBeNull();
    const blocks = layout!.levels
      .map((l) => ({ top: l.labelTop, bottom: l.labelTop + l.labelHeight }))
      .sort((a, b) => a.top - b.top);
    expect(layout!.levels.find((l) => l.kind === "target")?.labelHeight).toBe(LABEL_TWO_LINE_HEIGHT);
    expect(blocks[0]!.top).toBeGreaterThanOrEqual(0);
    expect(blocks[blocks.length - 1]!.bottom).toBeLessThanOrEqual(VIEW_HEIGHT);
    for (let i = 1; i < blocks.length; i += 1) expect(blocks[i]!.top).toBeGreaterThanOrEqual(blocks[i - 1]!.bottom);
  });
});
describe("loss colour token (Requirement 197.5)", () => {
  const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
  const blocks = cssBlocks(css);
  const decl = (selector: string, property: string): string | undefined => {
    const block = blocks.find((b) => b.media === null && b.selector === selector);
    return declarationsOf(block?.body ?? "").find(([k]) => k === property)?.[1];
  };
  it("declares --hh-chart-loss as #ff4d4d on the chart panel and uses it for the loss line", () => {
    expect(decl(".trade-chart-panel", "--hh-chart-loss")).toBe("#ff4d4d");
    expect(decl(".trade-chart-result-loss", "fill")).toBe("var(--hh-chart-loss)");
    expect(decl(".trade-chart-result-profit", "fill")).toBe("var(--hh-color-correct)");
  });
});
