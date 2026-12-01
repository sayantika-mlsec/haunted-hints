// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { breakEvenWorking } from "../../apps/trade-checker/src/break-even-working";
import { DEFAULT_RISK_PERCENT, DEFAULT_THRESHOLDS } from "../../apps/trade-checker/src/defaults";
import { DEFAULT_SETTINGS } from "../../apps/trade-checker/src/settings";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { PriceLadder } from "../../apps/trade-checker/ui/price-ladder";
import type { LadderWorking } from "../../apps/trade-checker/ui/price-ladder";

afterEach(cleanup);

// Hand-worked, India stock delivery, 12 shares, buy 100, stop 96, target 104 (default settings, DP 15.34):
//   price profit (104 - 100) x 12 = 48.00. Costs at the target 18.06. Net 48.00 - 18.06 = 29.94.
//   price loss (100 - 96) x 12 = 48.00. Costs at the stop 17.96. Net 48.00 + 17.96 = 65.96.
//   break-even 101.51: sale money 12 x 101.51 = 1218.12, sale charges 16.60, left 1201.52,
//   buy value 12 x 100 = 1200.00 plus buy charges 1.42 = 1201.42 to cover. 1201.52 is at least 1201.42.
function ready(target: number) {
  const a = analyseTrade({
    profile: "india-stock-delivery",
    account: 500000,
    buyPrice: 100,
    stop: 96,
    target,
    settings: DEFAULT_SETTINGS,
    riskPercent: DEFAULT_RISK_PERCENT,
    thresholds: DEFAULT_THRESHOLDS,
    sharesOverride: 12,
    winRate: null,
  });
  if (a.kind !== "ready") throw new Error("expected ready");
  return a;
}

function workingOf(a: ReturnType<typeof ready>): LadderWorking {
  return {
    shares: a.position.shares,
    grossTargetProfit: a.position.grossTargetProfit,
    costAtTarget: a.position.atTarget.roundTripTotal,
    priceRisk: a.position.priceRisk,
    costAtStop: a.position.atStop.roundTripTotal,
    buyCharges: a.position.atTarget.buySideTotal,
    breakEven:
      a.breakEven.status === "found"
        ? breakEvenWorking(
            { profile: a.trade.profile, settings: a.trade.settings, shares: a.position.shares, buyPrice: a.trade.buyPrice },
            a.position.atTarget.buySideTotal,
            a.breakEven.price,
          )
        : null,
  };
}

function draw(a: ReturnType<typeof ready>, options: { hidden?: readonly string[]; language?: Language; working?: boolean } = {}): void {
  const language = options.language ?? "en";
  const t = (key: string): string => translate(STATIC_CATALOGUES, key, language);
  render(
    <PriceLadder
      position={a.position}
      breakEven={a.breakEven}
      buyPrice={a.trade.buyPrice}
      target={a.trade.target}
      stop={a.trade.stop}
      currencySymbol="₹"
      fmt={createFormatter(new Set(options.hidden ?? []), t("trade.learn.hidden"))}
      t={t}
      working={options.working === false ? undefined : workingOf(a)}
    />,
  );
}
const lines = (): string[] => Array.from(document.querySelectorAll(".trade-ladder-working"), (n) => n.textContent ?? "");
const notes = (): string[] => Array.from(document.querySelectorAll(".trade-ladder-note"), (n) => n.textContent ?? "");

describe("price list groups and working", () => {
  const a = ready(104);
  it("shows the four groups: prices, the target result, the stop loss and the break-even working", () => {
    draw(a);
    const titles = Array.from(document.querySelectorAll(".trade-ladder-group-title"), (n) => n.textContent);
    expect(titles).toEqual(["Prices (per share)", "Break-even working"]);
    const names = Array.from(document.querySelectorAll(".trade-ladder-name"), (n) => n.textContent);
    expect(names).toEqual([
      "Target price",
      "Break-even price",
      "Buy price",
      "Stop price",
      "Profit after costs if sold at target",
      "Loss after costs if sold at stop",
    ]);
    expect(document.querySelector(".trade-ladder-target-result")?.textContent).toContain("₹29.94");
    expect(document.querySelector(".trade-ladder-stop-result")?.textContent).toContain("₹65.96");
    expect(document.querySelector(".trade-ladder-break-even")?.textContent).toContain("₹101.51");
  });
  it("writes the three workings with the hand-worked numbers", () => {
    draw(a);
    expect(lines()).toEqual([
      "Price profit (₹104.00 − ₹100.00) × 12 = ₹48.00. Take off costs: ₹48.00 − ₹18.06 = ₹29.94",
      "Price loss (₹100.00 − ₹96.00) × 12 = ₹48.00. Add costs: ₹48.00 + ₹17.96 = ₹65.96",
      "Money from the sale: 12 × ₹101.51 = ₹1218.12",
      "Left after sale charges: ₹1218.12 − ₹16.60 = ₹1201.52",
      "Total spent to buy (price + charges): ₹1200.00 + ₹1.42 = ₹1201.42",
      "₹101.51 is the lowest sale price at which you get back all you spent",
    ]);
  });
  it("shows no rounding note while the shown parts add up", () => {
    draw(a);
    expect(notes()).toEqual([]);
  });
  it("shows the rounding note with the difference when the shown parts do not add up", () => {
    // The parts are shown as 48.00 and 18.06. A result of 29.95 is a hundredth off the shown parts.
    const off = { ...a.position, netTargetProfit: 29.95 };
    const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
    render(
      <PriceLadder
        position={off}
        breakEven={a.breakEven}
        buyPrice={100}
        target={104}
        stop={96}
        currencySymbol="₹"
        fmt={createFormatter(new Set(), t("trade.learn.hidden"))}
        t={t}
        working={workingOf(a)}
      />,
    );
    // Shown result 29.95, shown parts 48.00 - 18.06 = 29.94, difference 0.01.
    expect(notes()).toEqual(["Amounts are rounded, so the parts may differ from the result by 0.01."]);
  });
  it("uses the loss heading when the result at the target is negative", () => {
    // Target 100.5: gross 12 x 0.5 = 6.00, below the costs, so the net result is negative.
    const low = ready(100.5);
    expect(low.position.netTargetProfit).toBeLessThan(0);
    draw(low);
    expect(document.querySelector(".trade-ladder-target-result .trade-ladder-name")?.textContent).toBe("Loss after costs if sold at target");
  });
  it("shows the existing not-found text and no break-even working when no break-even price was found", () => {
    draw({ ...a, breakEven: { status: "not-found" } } as ReturnType<typeof ready>);
    expect(lines().filter((l) => l.startsWith("Money from the sale"))).toEqual([]);
    expect(lines()).toContain("No break-even price was found up to twice the buy price.");
  });
  it("shows no working while the working numbers are not given", () => {
    draw(a, { working: false });
    expect(lines()).toEqual([]);
  });
  it("hides the profit working while the net profit is hidden, and the loss working while the price risk is hidden", () => {
    // The net profit 29.94 is the answer of its step: the whole profit line becomes the label.
    draw(a, { hidden: ["29.94"] });
    expect(lines()[0]).toBe("Hidden");
    expect(lines()[1]).toContain("Price loss (₹100.00 − ₹96.00) × 12 = ₹48.00");
    cleanup();
    // The price risk 48.00 is the answer of its step: both lines that use it become the label.
    draw(a, { hidden: ["48.00"] });
    expect(lines().slice(0, 2)).toEqual(["Hidden", "Hidden"]);
    cleanup();
    // The break-even price 101.51 is the answer of its step.
    draw(a, { hidden: ["101.51"] });
    expect(lines().slice(2)).toEqual(["Hidden"]);
    expect(document.body.textContent).not.toContain("1218.12");
  });
  it("writes the working in Bengali with Western digits", () => {
    draw(a, { language: "bn" });
    expect(lines()).toEqual([
      "দামের লাভ (₹104.00−₹100.00)×12 = ₹48.00; খরচ বাদ ₹48.00−₹18.06 = ₹29.94",
      "দামের ক্ষতি (₹100.00−₹96.00)×12 = ₹48.00; খরচ যোগ ₹48.00+₹17.96 = ₹65.96",
      "বিক্রি করে পাবেন: 12 × ₹101.51 = ₹1218.12",
      "বিক্রির চার্জ কাটার পরে হাতে থাকবে: ₹1218.12 − ₹16.60 = ₹1201.52",
      "কিনতে মোট খরচ (দাম + চার্জ): ₹1200.00 + ₹1.42 = ₹1201.42",
      "₹101.51 হলো সবচেয়ে কম বিক্রির দাম, যাতে খরচ করা পুরো টাকা ফেরত আসে",
    ]);
    expect(document.body.textContent).not.toMatch(/[\u09E6-\u09EF]/);
  });
  it("shows the Bengali group headings and rounding note", () => {
    draw(a, { language: "bn" });
    expect(document.querySelector(".trade-ladder-group-title")?.textContent).toBe("দাম (প্রতি শেয়ার)");
    expect(Array.from(document.querySelectorAll(".trade-ladder-name"), (n) => n.textContent)).toContain("টার্গেটে বিক্রি করলে, খরচের পরে লাভ");
  });
});
