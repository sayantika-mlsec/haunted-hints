// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import type { Language } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { CURRENCY_KEY } from "../../apps/trade-checker/src/currency";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { simulateAccounts } from "../../apps/trade-checker/src/simulator/accounts";
import { RUN_COUNT } from "../../apps/trade-checker/src/simulator/constants";
import { hitShare, streakLoss, streakLossPercent, summarise } from "../../apps/trade-checker/src/simulator/figures";
import { HIGH_PERCENT, MEDIAN_PERCENT, valueAtPercent } from "../../apps/trade-checker/src/simulator/percentile";
import { seedFor } from "../../apps/trade-checker/src/simulator/seed";
import { simulateStreaks } from "../../apps/trade-checker/src/simulator/simulate";
import { winBasisPoints } from "../../apps/trade-checker/src/simulator/win-rate";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { MONEY_DECIMALS } from "../../apps/trade-checker/ui/money-decimals";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

// The wrapper calls the real function, so results are real and calls can be counted.
vi.mock("../../apps/trade-checker/src/simulator/simulate", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../apps/trade-checker/src/simulator/simulate")>();
  return { ...real, simulateStreaks: vi.fn(real.simulateStreaks) };
});

afterEach(() => {
  cleanup();
  vi.mocked(simulateStreaks).mockClear();
});

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);

function renderApp(): void {
  render(<TradeApp applyTitle={vi.fn()} />);
}

function mustButton(label: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).filter((b) => b.textContent === label);
  expect(found).toHaveLength(1);
  return found[0];
}

function controls(label: string): HTMLInputElement[] {
  return Array.from(document.querySelectorAll("label"))
    .filter((l) => l.textContent === label)
    .map((l) => document.getElementById(l.htmlFor) as HTMLInputElement);
}

function control(label: string): HTMLInputElement {
  const found = controls(label);
  expect(found).toHaveLength(1);
  return found[0];
}

function edit(labelKey: string, value: string): void {
  fireEvent.change(control(text(labelKey)), { target: { value } });
}

function openTab(key: "check" | "learn" | "simulate"): void {
  const name = text("trade.tabs." + key);
  const tabs = Array.from(document.querySelectorAll('[role="tab"]')).filter((el) => el.textContent === name);
  expect(tabs).toHaveLength(1);
  fireEvent.click(tabs[0]);
}

function query(selector: string): Element {
  const found = document.querySelector(selector);
  if (found === null) throw new Error("missing " + selector);
  return found;
}

const WIN_RATE_LABEL = "trade.sim.field.win-rate";
const EDGE_LABEL = "trade.edge.win-rate";
const winRateBoxes = (): HTMLInputElement[] => controls(text(WIN_RATE_LABEL));
const edgeBoxes = (): HTMLInputElement[] => controls(text(EDGE_LABEL));
const resultsText = (): string => document.querySelector(".trade-sim-results")?.textContent ?? "";
const runAgain = (): HTMLButtonElement => mustButton(text("trade.sim.run-again"));

/** The page analysis for the Starting_Example with only the win rate typed. */
function readyAnalysis(winRate: string): Extract<ReturnType<typeof analyseTrade>, { kind: "ready" }> {
  const analysis = analyseTrade(toRaw({ ...initialForm(), winRate, touched: true }));
  if (analysis.kind !== "ready") throw new Error("position is not ready");
  return analysis;
}

/**
 * The six result sentences, recomputed from the Streak_List and the page values.
 * Win rate 50 is 5000 basis points. loss = high x net stop loss, percent = loss / account x 100,
 * share = hits x 100 / 2000.
 */
function expectedSentences(winRate: string, counter: number, trades: number, checkLength: number): string[] {
  const analysis = readyAnalysis(winRate);
  const list = simulateStreaks(winBasisPoints(Number(winRate)), trades, RUN_COUNT, seedFor(counter));
  const s = summarise(list);
  const loss = streakLoss(s.high, analysis.position.netStopLoss);
  const percent = streakLossPercent(loss, analysis.trade.account);
  const symbol = text(CURRENCY_KEY[analysis.trade.profile]);
  const t = (key: string): string => text(key);
  return [
    fillTemplate(t("trade.sim.result.median"), { streak: displayNumber(s.median, 0) }),
    fillTemplate(t("trade.sim.result.high"), { streak: displayNumber(s.high, 0) }),
    fillTemplate(t("trade.sim.result.longest"), { streak: displayNumber(s.max, 0) }),
    fillTemplate(t("trade.sim.result.chance"), {
      share: displayNumber(hitShare(list, checkLength), 1),
      length: displayNumber(checkLength, 0),
    }),
    fillTemplate(t("trade.sim.result.loss"), {
      streak: displayNumber(s.high, 0),
      amount: symbol + displayNumber(loss, 2),
      percent: displayNumber(percent, 2),
    }),
    fillTemplate(t("trade.sim.runs-note"), { runs: displayNumber(RUN_COUNT, 0) }),
  ];
}

const allShown = (sentences: readonly string[]): boolean => sentences.every((s) => resultsText().includes(s));

const tileValue = (name: string): string => document.querySelector(`.trade-sim-tile-${name} .trade-sim-tile-value`)?.textContent ?? "";

/**
 * Every figure of the Card. The longest-streak, chance and runs-note sentences are read from
 * `.trade-sim-results`. The median and the 95th percentile (high) are read from their own tiles in `.trade-sim-tiles`,
 * because their sentences were removed. The Typical deepest drop is the 50th nearest-rank percentile of the Drop_List
 * and the Bad-luck drop is the 95th, each with 1 decimal and the percent sign.
 */
interface CardFigures {
  readonly kept: string[];
  readonly median: string;
  readonly high: string;
  readonly typicalDrop: string;
  readonly badDrop: string;
}

/** Recomputes the Card figures. This calls simulateStreaks, so call it before a test counts calls. */
function cardFigures(winRate: string, counter: number, trades: number, checkLength: number): CardFigures {
  const analysis = readyAnalysis(winRate);
  const s = summarise(simulateStreaks(winBasisPoints(Number(winRate)), trades, RUN_COUNT, seedFor(counter)));
  const { drops } = simulateAccounts(
    winBasisPoints(Number(winRate)),
    trades,
    RUN_COUNT,
    seedFor(counter),
    analysis.trade.account,
    analysis.position.netTargetProfit,
    analysis.position.netStopLoss,
  );
  const dropTile = (percent: number): string =>
    fillTemplate(text("trade.sim.tile.percent.value"), { percent: displayNumber(valueAtPercent(drops, percent), 1) });
  const sentences = expectedSentences(winRate, counter, trades, checkLength);
  return {
    kept: [sentences[2], sentences[3], sentences[5]],
    median: displayNumber(s.median, 0),
    high: displayNumber(s.high, 0),
    typicalDrop: dropTile(MEDIAN_PERCENT),
    badDrop: dropTile(HIGH_PERCENT),
  };
}

const allFiguresShown = (f: CardFigures): boolean =>
  allShown(f.kept) &&
  tileValue("median") === f.median &&
  tileValue("high") === f.high &&
  tileValue("drop-typical") === f.typicalDrop &&
  tileValue("drop-bad") === f.badDrop;

describe("Simulate Stage: its own win-rate box", () => {
  it("renders the Edge box once on each tab, and the Simulate box once, on the Simulate tab only", () => {
    renderApp();
    for (const tab of ["check", "learn", "simulate"] as const) {
      openTab(tab);
      expect(edgeBoxes()).toHaveLength(1);
      expect(edgeBoxes()[0].closest(".trade-edge-section")).not.toBeNull();
      expect(edgeBoxes()[0].closest("fieldset")).toBeNull();
      if (tab === "simulate") {
        expect(winRateBoxes()).toHaveLength(1);
        const box = winRateBoxes()[0];
        expect(box.closest(".trade-sim-stage")).not.toBeNull();
        expect(box.closest("fieldset")).toBeNull();
        expect(box.closest(".trade-sim-section")).toBeNull();
        expect(box.closest(".trade-edge-section")).toBeNull();
      } else {
        expect(winRateBoxes()).toHaveLength(0);
      }
    }
  });

  it("keeps each typed value apart across tab changes, with the Card figures from the Simulate box", () => {
    // Edge box 30, Simulate box 50. The Card figures use 50 only. The Edge box keeps 30 and the Simulate box keeps 50.
    renderApp();
    edit(EDGE_LABEL, "30");
    openTab("simulate");
    expect(winRateBoxes()[0].value).toBe("");
    edit(WIN_RATE_LABEL, "50");
    for (const tab of ["check", "learn", "simulate", "check"] as const) {
      openTab(tab);
      expect(edgeBoxes()[0].value).toBe("30");
      expect(allFiguresShown(cardFigures("50", 0, 100, 5))).toBe(true);
    }
    openTab("simulate");
    expect(winRateBoxes()[0].value).toBe("50");
  });

  it("changing one box leaves the other unchanged, in both directions", () => {
    // Edge 40, then Simulate 55: the Edge box still reads 40. Then Edge 10: the Simulate box still reads 55
    // and the Card figures are those of 55 (5500 basis points), not of 10.
    renderApp();
    edit(EDGE_LABEL, "40");
    openTab("simulate");
    edit(WIN_RATE_LABEL, "55");
    expect(edgeBoxes()[0].value).toBe("40");
    edit(EDGE_LABEL, "10");
    expect(winRateBoxes()[0].value).toBe("55");
    expect(allFiguresShown(cardFigures("55", 0, 100, 5))).toBe(true);
    fireEvent.click(runAgain());
    expect(winRateBoxes()[0].value).toBe("55");
    expect(edgeBoxes()[0].value).toBe("10");
  });

  it("shows the prompt while the Simulate box is empty, whatever the Edge box holds", () => {
    renderApp();
    edit(EDGE_LABEL, "40");
    openTab("simulate");
    expect(query(".trade-sim-section").textContent).toContain(text("trade.sim.prompt"));
    expect(controls(text("trade.sim.field.trades"))).toHaveLength(0);
  });

  it("shows the note and the box, but no count input and no Run again, while the win rate is empty", () => {
    renderApp();
    openTab("simulate");
    const stage = query(".trade-sim-stage");
    expect(stage.textContent).toContain(text("trade.sim.stage.note"));
    expect(winRateBoxes()).toHaveLength(1);
    expect(controls(text("trade.sim.field.trades"))).toHaveLength(0);
    expect(controls(text("trade.sim.field.streak"))).toHaveLength(0);
    expect(Array.from(document.querySelectorAll("button")).some((b) => b.textContent === text("trade.sim.run-again"))).toBe(
      false,
    );
    expect(query(".trade-sim-section").textContent).toContain(text("trade.sim.prompt"));
  });
});

describe("Simulate Stage: Run again", () => {
  it("starts a new run in the Card, with one more simulation call", () => {
    // Win rate 50 is 5000 basis points, 100 trades, check length 5. The counter goes 0 -> 1, so the
    // Card must show the figures for seedFor(1). Those differ from the figures for seedFor(0).
    const first = expectedSentences("50", 0, 100, 5);
    const second = expectedSentences("50", 1, 100, 5);
    expect(second).not.toEqual(first);
    const firstFigures = cardFigures("50", 0, 100, 5);
    const secondFigures = cardFigures("50", 1, 100, 5);
    vi.mocked(simulateStreaks).mockClear();

    renderApp();
    openTab("simulate");
    edit(WIN_RATE_LABEL, "50");
    expect(allFiguresShown(firstFigures)).toBe(true);
    const calls = (): number => vi.mocked(simulateStreaks).mock.calls.length;
    const before = calls();
    expect(runAgain().closest(".trade-sim-stage")).not.toBeNull();
    fireEvent.click(runAgain());
    expect(allFiguresShown(secondFigures)).toBe(true);
    expect(calls()).toBe(before + 1);
  });
});

describe("Simulate Stage: learning lock", () => {
  it("disables the Stage controls during a lesson and enables them after Leave", () => {
    renderApp();
    openTab("simulate");
    edit(WIN_RATE_LABEL, "50");
    const locked = (): boolean[] => [
      winRateBoxes()[0].disabled,
      edgeBoxes()[0].disabled,
      control(text("trade.sim.field.trades")).disabled,
      control(text("trade.sim.field.streak")).disabled,
      runAgain().disabled,
    ];
    expect(locked()).toEqual([false, false, false, false, false]);
    fireEvent.click(mustButton(text("trade.learn.start")));
    expect(locked()).toEqual([true, true, true, true, true]);
    fireEvent.click(mustButton(text("trade.learn.leave")));
    expect(locked()).toEqual([false, false, false, false, false]);
  });
});

describe("Simulate Stage: money figures", () => {
  it("shows the symbol and the money text for Win size and Loss size outside a lesson", () => {
    // Win size = net target profit and Loss size = net stop loss, both after costs, both in money.
    // Each is shown as the currency symbol, then the number to MONEY_DECIMALS places. No R figure.
    const analysis = readyAnalysis("50");
    const symbol = text(CURRENCY_KEY[analysis.trade.profile]);
    expect(analysis.position.netTargetProfit).toBeGreaterThan(0);
    expect(analysis.position.netStopLoss).toBeGreaterThan(0);
    renderApp();
    openTab("simulate");
    edit(WIN_RATE_LABEL, "50");
    expect(query(".trade-sim-win-size .trade-sim-fact-value").textContent).toBe(
      symbol + displayNumber(analysis.position.netTargetProfit, MONEY_DECIMALS),
    );
    expect(query(".trade-sim-loss-size .trade-sim-fact-value").textContent).toBe(
      symbol + displayNumber(analysis.position.netStopLoss, MONEY_DECIMALS),
    );
  });

  it("shows the hidden label with no currency symbol for Win size while its answer is unresolved", () => {
    const analysis = readyAnalysis("50");
    const symbol = text(CURRENCY_KEY[analysis.trade.profile]);
    renderApp();
    openTab("simulate");
    edit(WIN_RATE_LABEL, "50");
    fireEvent.click(mustButton(text("trade.learn.start")));
    const value = query(".trade-sim-win-size .trade-sim-fact-value");
    expect(value.textContent).toBe(text("trade.learn.hidden"));
    expect(value.textContent).not.toContain(symbol);
    expect(value.querySelector(".trade-currency")).toBeNull();
  });

  it("shows Runs as plain text 2000 with no input", () => {
    // RUN_COUNT is 2000, written with displayNumber(2000, 0).
    renderApp();
    openTab("simulate");
    edit(WIN_RATE_LABEL, "50");
    const runs = query(".trade-sim-runs");
    expect(runs.textContent).toBe(text("trade.sim.stage.runs") + " " + displayNumber(RUN_COUNT, 0));
    expect(runs.querySelector("input, select, button, textarea")).toBeNull();
    expect(RUN_COUNT).toBe(2000);
    expect(controls(text("trade.sim.stage.runs"))).toHaveLength(0);
  });
});
