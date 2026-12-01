// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import type { Language } from "skeleton";
import type { AccountBandPoint } from "../../apps/trade-checker/src/simulator/accounts";
import { AccountChart } from "../../apps/trade-checker/ui/account-chart";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";

afterEach(cleanup);

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);
const HIDDEN = text("trade.learn.hidden");

// Hand-worked fixture: account 1000, 10 trades per run, 2000 runs. Trade 0 holds the account. Trade 10 has a low of 800,
// a middle of 1000 and a high of 1200 (the three percentiles of the balances at the last sampled trade).
// y of the start line = 150 - (1000 - 800) / (1200 - 800) x 126 = 150 - 63 = 87, the middle of the plot box.
const BAND: readonly AccountBandPoint[] = [
  { trade: 0, low: 1000, middle: 1000, high: 1000 },
  { trade: 10, low: 800, middle: 1000, high: 1200 },
];
const WIN = 200;
const LOSS = 100;

function draw(options: { hidden?: readonly string[]; band?: readonly AccountBandPoint[]; trades?: number; language?: Language } = {}): void {
  const language = options.language ?? "en";
  render(
    <AccountChart
      band={options.band ?? BAND}
      account={1000}
      tradesPerRun={options.trades ?? 10}
      runCount={2000}
      netTargetProfit={WIN}
      netStopLoss={LOSS}
      currencySymbol="$"
      fmt={createFormatter(new Set(options.hidden ?? []), text("trade.learn.hidden", language))}
      t={(key) => text(key, language)}
    />,
  );
}

const svg = (): Element | null => document.querySelector("svg.trade-account-svg");
const labels = (): string[] => Array.from(document.querySelectorAll("svg text")).map((n) => n.textContent ?? "");
const money = (value: number): string => `$${displayNumber(value, 2)}`;
const summaryLines = (): string[] =>
  Array.from(document.querySelectorAll(".trade-account-summary > .trade-account-summary-line")).map((n) => n.textContent ?? "");

describe("Account_Chart markup (Requirement 154)", () => {
  it("shows the title with the trades per run", () => {
    draw();
    expect(document.querySelector(".trade-account-title")?.textContent).toBe("Account over 10 trades");
  });

  it("is one image with an accessible name and a summary it points to", () => {
    draw();
    expect(document.querySelectorAll("svg")).toHaveLength(1);
    expect(svg()?.getAttribute("role")).toBe("img");
    expect(svg()?.getAttribute("aria-label")).toBe(
      `Line chart of the account value over 10 trades, from ${displayNumber(2000, 0)} simulated runs. The text below summarises the data.`,
    );
    const summary = document.getElementById(svg()?.getAttribute("aria-describedby") ?? "");
    expect(summary).not.toBeNull();
    expect(summary?.className).toBe("trade-account-summary");
  });

  it("writes the summary from the last sampled trade, money with the symbol and 2 decimals", () => {
    draw();
    expect(summaryLines()).toEqual([
      `Start: ${money(1000)}`,
      `Typical after 10 trades: ${money(1000)}`,
      `At least 90 in 100 runs: ${money(800)} to ${money(1200)}`,
    ]);
  });

  it("writes the two legend lines, each with a swatch", () => {
    draw();
    const lines = Array.from(document.querySelectorAll(".trade-account-legend > .trade-account-legend-line"));
    expect(lines.map((n) => n.textContent)).toEqual([
      "Line: the typical run (middle value)",
      "Shaded: at least 90 in every 100 runs, at each trade",
    ]);
    expect(lines.map((n) => n.firstElementChild?.getAttribute("class"))).toEqual([
      "trade-account-swatch trade-account-swatch-line",
      "trade-account-swatch trade-account-swatch-band",
    ]);
    expect(document.querySelector(".trade-account-caption")).toBeNull();
  });

  it("writes the labels and no other text inside the SVG", () => {
    draw();
    // The start label, the typical label, the lowest value (800 is the lowest plotted value) and the two trade labels.
    expect(labels().sort()).toEqual([money(800), "Start $1000.00", "Typical $1000.00", "trade 0", "trade 10"]);
  });

  it("draws the band, a solid middle line and a dashed start line, in this order, all hidden from assistive technology", () => {
    draw();
    const parts = Array.from(svg()?.children ?? []);
    expect(parts.map((part) => part.tagName.toLowerCase())).toEqual(["path", "polyline", "line", "text", "text", "text", "text", "text"]);
    expect(parts.slice(0, 3).map((part) => part.getAttribute("class"))).toEqual([
      "trade-account-band",
      "trade-account-middle",
      "trade-account-start-line",
    ]);
    for (const part of parts) expect(part.getAttribute("aria-hidden"), part.tagName).toBe("true");
    // Hand-worked: the band covers x 16 to 304. At trade 0 the low and the high are both 1000, y 87. At trade 10 the low 800
    // is y 150 and the high 1200 is y 24. The outline goes along the lows, then back along the highs. The start line is at
    // y 87, the middle of the plot box.
    expect(parts[0].getAttribute("d")).toBe("M 16 87 L 304 150 L 304 24 L 16 87 Z");
    expect(parts[1].getAttribute("points")).toBe("16,87 304,87");
    expect(parts[2].getAttribute("y1")).toBe("87");
    expect(parts[2].getAttribute("y2")).toBe("87");
  });

  it("holds no style attribute, no colour value, no gradient and no trade-chart class", () => {
    draw();
    const html = document.body.innerHTML;
    expect(html).not.toMatch(/\sstyle=/);
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|gradient/i);
    expect(html).not.toMatch(/\b(fill|stroke)=/);
    expect(html).not.toMatch(/trade-chart-/);
    expect(html).not.toMatch(/<animate|<set\b/);
  });

  it("writes Western digits only, in Bengali too, with the Bengali texts", () => {
    draw({ language: "bn" });
    expect(document.body.textContent).not.toMatch(/[\u09E6-\u09EF]/);
    expect(document.querySelector(".trade-account-title")?.textContent).toBe(
      text("trade.account.title", "bn").replace("{trades}", "10"),
    );
    expect(labels()).toContain(text("trade.account.label.start", "bn").replace("{amount}", money(1000)));
    expect(labels()).toContain(text("trade.account.label.middle", "bn").replace("{amount}", money(1000)));
    expect(summaryLines()).toEqual([
      `শুরু: ${money(1000)}`,
      `10টি ট্রেডের পরে সাধারণত: ${money(1000)}`,
      `100টির অন্তত 90টি রানে: ${money(800)} থেকে ${money(1200)}`,
    ]);
  });

  it("shows nothing for no sampled trade or a trades per run that is not above 0", () => {
    draw({ band: [] });
    expect(document.body.textContent).toBe("");
    cleanup();
    draw({ trades: 0 });
    expect(document.body.textContent).toBe("");
  });
});

describe("Account_Chart in learning mode (Requirement 157)", () => {
  // The win size is 200 and the loss size is 100, so the money texts are "200.00" and "100.00".
  const HIDDEN_PANEL = `Account over 10 tradesHidden`;

  it("shows the title and the hidden label alone while only the win size is hidden", () => {
    draw({ hidden: [displayNumber(WIN, 2)] });
    expect(document.body.textContent).toBe(HIDDEN_PANEL);
    expect(svg()).toBeNull();
    expect(document.querySelector(".trade-account-legend")).toBeNull();
    expect(document.querySelector(".trade-account-summary")).toBeNull();
  });

  it("shows the title and the hidden label alone while only the loss size is hidden", () => {
    draw({ hidden: [displayNumber(LOSS, 2)] });
    expect(document.body.textContent).toBe(HIDDEN_PANEL);
  });

  it("shows the title and the hidden label alone while both sizes are hidden", () => {
    draw({ hidden: [displayNumber(WIN, 2), displayNumber(LOSS, 2)] });
    expect(document.body.textContent).toBe(HIDDEN_PANEL);
    expect(HIDDEN).toBe("Hidden");
  });

  it("keeps the figures when neither size is hidden", () => {
    draw({ hidden: ["7"] });
    expect(svg()).not.toBeNull();
    expect(document.querySelector(".trade-account-summary")?.textContent).toContain(money(1000));
  });

  it("writes no currency symbol before a value that the formatter hides", () => {
    // 800.00 is hidden: the summary shows the label alone where the low value is, with no symbol before it.
    draw({ hidden: [displayNumber(800, 2)] });
    expect(summaryLines()[2]).toBe(`At least 90 in 100 runs: ${HIDDEN} to ${money(1200)}`);
    expect(document.querySelector(".trade-account-summary")?.textContent).not.toContain(`$${HIDDEN}`);
  });
});
