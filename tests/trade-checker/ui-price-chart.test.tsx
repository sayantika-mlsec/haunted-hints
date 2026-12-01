// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import enJson from "../../apps/trade-checker/i18n/en.json";
import bnJson from "../../apps/trade-checker/i18n/bn.json";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { PriceChart } from "../../apps/trade-checker/ui/price-chart";
import { PriceLadder } from "../../apps/trade-checker/ui/price-ladder";
import type { PositionResult } from "../../apps/trade-checker/src/position";

// Requirement 138 (Price_Chart) and 144 (new keys).

afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const tBn = (key: string): string => translate(STATIC_CATALOGUES, key, "bn");
const fmt = createFormatter(new Set(), "");

// Hand-worked example (the mockup numbers): target 276.76, stop 265.28, buy 268.15, break-even 268.76.
// Net profit at the target 223.98, net loss at the stop 97.46, R = 2.79.
// The target and stop labels are two lines each (Requirement 197): line 1 sells at the price, line 2 gives the result
// after costs with no sign. The stop figure 97.46 is a loss, so line 2 reads Loss.
const position = { netTargetProfit: 223.98, netStopLoss: 97.46, rMultiple: 2.79 } as unknown as PositionResult;
const found = { status: "found", price: 268.76, cents: 26876n } as const;
const notFound = { status: "not-found" } as const;

function renderChart(over: Partial<Parameters<typeof PriceChart>[0]> = {}): void {
  render(
    <PriceChart
      position={position}
      breakEven={found}
      buyPrice={268.15}
      target={276.76}
      stop={265.28}
      currencySymbol="₹"
      fmt={fmt}
      t={t}
      {...over}
    />,
  );
}

const svg = (): SVGSVGElement | null => document.querySelector("svg");
const labelLines = (cls: string): string[] =>
  Array.from(document.querySelectorAll(`.${cls} tspan`), (n) => n.textContent ?? "");

describe("PriceChart labels", () => {
  it("shows the formatted analysis values in the four labels", () => {
    renderChart();
    expect(labelLines("trade-chart-label-target")).toEqual(["Sell at target ₹276.76", "Profit after costs ₹223.98 (2.79R)"]);
    expect(labelLines("trade-chart-label-breakeven")).toEqual(["Break-even ₹268.76"]);
    expect(labelLines("trade-chart-label-buy")).toEqual(["Buy ₹268.15"]);
    expect(labelLines("trade-chart-label-stop")).toEqual(["Sell at stop ₹265.28", "Loss after costs ₹97.46"]);
  });

  it("puts the second line 16 units lower, at the same x", () => {
    renderChart();
    const tspans = document.querySelectorAll(".trade-chart-label-target tspan");
    expect(tspans).toHaveLength(2);
    expect(tspans[0]?.getAttribute("dy")).toBeNull();
    expect(tspans[1]?.getAttribute("dy")).toBe("16");
    expect(tspans[1]?.getAttribute("x")).toBe("112");
  });

  it("leaves out the R figure while the stop is too tight", () => {
    renderChart({ stopTooTight: true });
    expect(labelLines("trade-chart-label-target")).toEqual(["Sell at target ₹276.76", "Profit after costs ₹223.98"]);
    expect(document.body.textContent).not.toContain("2.79");
  });
});

describe("PriceChart drawing", () => {
  it("sets the svg attributes of Requirement 138.2", () => {
    renderChart();
    const el = svg()!;
    // The drawing is 246 high (40 above the target line, 40 under the stop line). It was 238 with 36 and 36.
    expect(el.getAttribute("viewBox")).toBe("0 0 360 246");
    expect(el.getAttribute("role")).toBe("img");
    expect(el.getAttribute("aria-label")).toBe(
      "Price levels: target ₹276.76, break-even ₹268.76, buy ₹268.15, stop ₹265.28",
    );
  });

  it("draws the bar and its two parts", () => {
    renderChart();
    const rects = Array.from(document.querySelectorAll("rect"));
    expect(rects).toHaveLength(3);
    const [bar, good, bad] = rects;
    for (const r of [bar, good, bad]) {
      expect(r?.getAttribute("x")).toBe("60");
      expect(r?.getAttribute("width")).toBe("40");
      expect(r?.getAttribute("rx")).toBe("6");
    }
    // The bar starts at y 40. Buy y = 40 + (276.76 - 268.15) / 11.48 x 166 = 40 + 124.5 = 164.5.
    // The parts meet at the buy line: good 164.5 - 40 = 124.5 high, bad 206 - 164.5 = 41.5 high.
    expect(bar?.getAttribute("y")).toBe("40");
    expect(bar?.getAttribute("height")).toBe("166");
    expect(Number(good?.getAttribute("y"))).toBe(40);
    expect(Number(good?.getAttribute("height"))).toBeCloseTo(124.5, 6);
    expect(Number(bad?.getAttribute("y"))).toBeCloseTo(164.5, 6);
    expect(Number(bad?.getAttribute("height"))).toBeCloseTo(41.5, 6);
  });

  it("draws four lines from x 50 to x 350 with the stroke widths and the dash", () => {
    renderChart();
    const lines = Array.from(document.querySelectorAll("line"));
    expect(lines).toHaveLength(4);
    for (const l of lines) {
      expect(l.getAttribute("x1")).toBe("50");
      expect(l.getAttribute("x2")).toBe("350");
    }
    const by = (name: string): Element => document.querySelector(`.trade-chart-line-${name}`)!;
    expect(by("target").getAttribute("stroke-width")).toBe("2");
    expect(by("target").getAttribute("y1")).toBe("40");
    expect(by("target").hasAttribute("stroke-dasharray")).toBe(false);
    expect(by("breakeven").getAttribute("stroke-width")).toBe("1.5");
    expect(by("breakeven").getAttribute("stroke-dasharray")).toBe("5 4");
    expect(by("buy").getAttribute("stroke-width")).toBe("2");
    expect(by("buy").hasAttribute("stroke-dasharray")).toBe(false);
    expect(by("stop").getAttribute("stroke-width")).toBe("2");
    expect(by("stop").getAttribute("y1")).toBe("206");
  });

  it("puts the four labels at x 112", () => {
    renderChart();
    const texts = Array.from(document.querySelectorAll("text"));
    expect(texts).toHaveLength(4);
    for (const x of texts) expect(x.getAttribute("x")).toBe("112");
  });

  it("holds no <defs>, no gradient, no animation and no style attribute", () => {
    renderChart();
    const panel = document.querySelector(".trade-chart-panel")!;
    expect(panel.querySelector("defs")).toBeNull();
    expect(panel.querySelector("linearGradient, radialGradient, animate, animateTransform, set")).toBeNull();
    expect(panel.querySelector("[style]")).toBeNull();
  });

  it("names the panel with the existing ladder title", () => {
    renderChart();
    const h2 = document.querySelector(".trade-chart-panel h2")!;
    expect(h2.textContent).toBe(t("trade.ladder.title"));
    expect(h2.id).not.toBe("");
  });
});

describe("PriceChart cases", () => {
  it("draws three lines and a name without the break-even when none was found", () => {
    renderChart({ breakEven: notFound });
    expect(document.querySelectorAll("line")).toHaveLength(3);
    expect(document.querySelectorAll("text")).toHaveLength(3);
    expect(document.querySelector(".trade-chart-line-breakeven")).toBeNull();
    expect(svg()?.getAttribute("aria-label")).toBe("Price levels: target ₹276.76, buy ₹268.15, stop ₹265.28");
  });

  it("draws nothing and shows the placeholder while a figure is hidden", () => {
    const hidden = createFormatter(new Set([displayNumber(268.15, 2)]), t("trade.learn.hidden"));
    renderChart({ fmt: hidden });
    expect(svg()).toBeNull();
    expect(document.querySelector("rect, line, text")).toBeNull();
    expect(document.querySelector("p.trade-chart-hidden")?.textContent).toBe(t("trade.learn.hidden"));
    expect(document.querySelector(".trade-details-button")).not.toBeNull();
  });

  it("hides the chart when the profit is hidden", () => {
    const hidden = createFormatter(new Set([displayNumber(223.98, 2)]), t("trade.learn.hidden"));
    renderChart({ fmt: hidden });
    expect(svg()).toBeNull();
    expect(document.querySelector("p.trade-chart-hidden")).not.toBeNull();
  });

  it("draws nothing and shows no figure when the target is not above the buy price", () => {
    renderChart({ target: 268.15 });
    expect(svg()).toBeNull();
    expect(document.querySelector("p.trade-chart-hidden")).toBeNull();
    // Only the title and the list button are left. The list stays, closed, so the statements remain.
    const children = Array.from(document.querySelector(".trade-chart-panel")!.children, (c) => c.className);
    expect(children).toEqual(["trade-chart-title", "trade-details trade-chart-list"]);
    expect(document.querySelector("text")).toBeNull();
  });

  it("draws nothing when the stop is not below the buy price", () => {
    renderChart({ stop: 268.15 });
    expect(svg()).toBeNull();
  });

  it("keeps a break-even above the target inside the bar", () => {
    renderChart({ breakEven: { status: "found", price: 290, cents: 29000n } });
    const y = Number(document.querySelector(".trade-chart-line-breakeven")?.getAttribute("y1"));
    expect(y).toBeGreaterThanOrEqual(36);
    expect(labelLines("trade-chart-label-breakeven")).toEqual(["Break-even ₹290.00"]);
  });
});

describe("PriceChart list", () => {
  it("is closed on load and holds the unchanged ladder", () => {
    renderChart();
    const button = document.querySelector<HTMLButtonElement>(".trade-details-button")!;
    expect(button.textContent).toContain("Price levels as a list");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    const block = document.getElementById(button.getAttribute("aria-controls")!)!;
    expect(block.hasAttribute("hidden")).toBe(true);
    const list = block.querySelector("ol.trade-ladder-list")!;
    const rungs = Array.from(list.querySelectorAll(".trade-ladder-rung"), (n) => n.textContent);

    cleanup();
    render(
      <PriceLadder position={position} breakEven={found} buyPrice={268.15} target={276.76} stop={265.28} currencySymbol="₹" fmt={fmt} t={t} />,
    );
    const plain = Array.from(document.querySelectorAll(".trade-ladder-rung"), (n) => n.textContent);
    expect(rungs).toEqual(plain);
    expect(rungs).toHaveLength(4);
  });

  it("opens by the button and is named by the chart title", () => {
    renderChart();
    const button = document.querySelector<HTMLButtonElement>(".trade-details-button")!;
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    const block = document.getElementById(button.getAttribute("aria-controls")!)!;
    expect(block.hasAttribute("hidden")).toBe(false);
    const titleId = document.querySelector(".trade-chart-title")!.id;
    expect(block.querySelector("ol")?.getAttribute("aria-labelledby")).toBe(titleId);
    expect(block.querySelector(".trade-ladder-title")).toBeNull();
  });

  it("keeps the default PriceLadder output with its own title and no aria-labelledby", () => {
    render(
      <PriceLadder position={position} breakEven={found} buyPrice={268.15} target={276.76} stop={265.28} currencySymbol="₹" fmt={fmt} t={t} />,
    );
    expect(document.querySelector("h2.trade-ladder-title")?.textContent).toBe(t("trade.ladder.title"));
    expect(document.querySelector("ol")?.hasAttribute("aria-labelledby")).toBe(false);
  });
});

describe("Bengali chart", () => {
  it("draws the same four labels in Bengali with Western digits", () => {
    const bn = (key: string): string => tBn(key);
    renderChart({ t: bn });
    const text = Array.from(document.querySelectorAll("text"), (n) => n.textContent ?? "").join(" ");
    expect(text).toContain("টার্গেট");
    expect(text).toContain("276.76");
    expect(text).not.toMatch(/[\u09E6-\u09EF]/);
  });
});

describe("new chart keys", () => {
  const KEYS = [
    "trade.chart.aria",
    "trade.chart.aria-no-break-even",
    "trade.chart.sell-target",
    "trade.chart.sell-stop",
    "trade.chart.profit",
    "trade.chart.loss",
    "trade.chart.with-r",
    "trade.chart.breakeven",
    "trade.chart.buy",
    "trade.chart.list-button",
  ];
  const names = (text: string): string[] => [...new Set(Array.from(text.matchAll(/\{([^{}]*)\}/g), (m) => m[1] ?? ""))].sort();
  const en = enJson as Record<string, string>;
  const bn = bnJson as Record<string, { text: string; review: string }>;

  it("exist in English and Bengali with the same placeholders", () => {
    for (const key of KEYS) {
      expect(typeof en[key], key).toBe("string");
      expect(bn[key], key).toBeDefined();
      expect(names(bn[key]!.text), key).toEqual(names(en[key]!));
    }
  });

  it("are Bengali needs-review entries with Western digits only", () => {
    for (const key of KEYS) {
      expect(bn[key]!.review, key).toBe("needs-review");
      expect(bn[key]!.text, key).not.toMatch(/[\u09E6-\u09EF]/);
    }
  });
});
