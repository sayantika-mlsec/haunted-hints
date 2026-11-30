// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import type { Language } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { CURRENCY_KEY } from "../../apps/trade-checker/src/currency";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { simulateAccounts } from "../../apps/trade-checker/src/simulator/accounts";
import { MAX_TRADES_PER_RUN, RUN_COUNT } from "../../apps/trade-checker/src/simulator/constants";
import { hitShare, streakLoss, streakLossPercent, summarise } from "../../apps/trade-checker/src/simulator/figures";
import { HIGH_PERCENT, MEDIAN_PERCENT, valueAtPercent } from "../../apps/trade-checker/src/simulator/percentile";
import { seedFor } from "../../apps/trade-checker/src/simulator/seed";
import { simulateStreaks } from "../../apps/trade-checker/src/simulator/simulate";
import { winBasisPoints } from "../../apps/trade-checker/src/simulator/win-rate";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { MONEY_DECIMALS } from "../../apps/trade-checker/ui/money-decimals";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { SimulatorPanel } from "../../apps/trade-checker/ui/simulator-panel";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

// The wrapper calls the real function, so every other test in this file sees real results.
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

function buttonWith(label: string): HTMLButtonElement | null {
  const found = Array.from(document.querySelectorAll("button")).filter((b) => b.textContent === label);
  expect(found.length).toBeLessThanOrEqual(1);
  return found.length === 0 ? null : found[0];
}

function mustButton(label: string): HTMLButtonElement {
  const found = buttonWith(label);
  if (found === null) throw new Error("no button " + label);
  return found;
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

function edit(labelKey: string, value: string, language: Language = "en"): void {
  fireEvent.change(control(text(labelKey, language)), { target: { value } });
}

function languageButton(language: Language): HTMLElement {
  const button = document.querySelector<HTMLElement>(`.hh-language button[lang="${language}"]`);
  if (button === null) throw new Error("no language button");
  return button;
}

function section(): Element {
  const found = document.querySelector(".trade-sim-section");
  if (found === null) throw new Error("no simulator section");
  return found;
}

function stage(): Element {
  const found = document.querySelector(".trade-sim-stage");
  if (found === null) throw new Error("no simulator stage");
  return found;
}

const resultsText = (): string => document.querySelector(".trade-sim-results")?.textContent ?? "";
const resultNumbers = (): string[] => resultsText().match(/[0-9]+(?:\.[0-9]+)?/g)?.sort() ?? [];
const runAgain = (): HTMLButtonElement => mustButton(text("trade.sim.run-again"));
const simInputs = (): HTMLInputElement[] => Array.from(section().querySelectorAll("input"));

function precedes(a: Element, b: Element): boolean {
  return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

/** The page analysis for the Starting_Example with only the win rate typed. */
function readyAnalysis(winRate: string): Extract<ReturnType<typeof analyseTrade>, { kind: "ready" }> {
  const analysis = analyseTrade(toRaw({ ...initialForm(), winRate, touched: true }));
  if (analysis.kind !== "ready") throw new Error("position is not ready");
  return analysis;
}

interface Expected {
  readonly median: string;
  readonly high: string;
  readonly max: string;
  readonly share: string;
  /** The Typical deepest drop, in percent with 1 decimal, before the percent sign is added. */
  readonly typicalDrop: string;
  /** The Bad-luck drop, in percent with 1 decimal, before the percent sign is added. */
  readonly badDrop: string;
  readonly sentences: readonly string[];
}

/**
 * Recomputes every figure from the Streak_List, the Drop_List and the page values
 * (net stop loss, net target profit, account, check length), as the panel does.
 * The typical drop is the 50th nearest-rank percentile of the Drop_List and the bad-luck drop the 95th.
 */
function expectedFigures(
  winRate: string,
  counter: number,
  trades: number,
  checkLength: number,
  language: Language = "en",
): Expected {
  const analysis = readyAnalysis(winRate);
  const list = simulateStreaks(winBasisPoints(Number(winRate)), trades, RUN_COUNT, seedFor(counter));
  const s = summarise(list);
  const loss = streakLoss(s.high, analysis.position.netStopLoss);
  const percent = streakLossPercent(loss, analysis.trade.account);
  const share = hitShare(list, checkLength);
  const symbol = text(CURRENCY_KEY[analysis.trade.profile], language);
  const t = (key: string): string => text(key, language);
  const { drops } = simulateAccounts(
    winBasisPoints(Number(winRate)),
    trades,
    RUN_COUNT,
    seedFor(counter),
    analysis.trade.account,
    analysis.position.netTargetProfit,
    analysis.position.netStopLoss,
  );
  const out = {
    median: displayNumber(s.median, 0),
    high: displayNumber(s.high, 0),
    max: displayNumber(s.max, 0),
    share: displayNumber(share, 1),
    typicalDrop: displayNumber(valueAtPercent(drops, MEDIAN_PERCENT), 1),
    badDrop: displayNumber(valueAtPercent(drops, HIGH_PERCENT), 1),
  };
  return {
    ...out,
    sentences: [
      fillTemplate(t("trade.sim.result.median"), { streak: out.median }),
      fillTemplate(t("trade.sim.result.high"), { streak: out.high }),
      fillTemplate(t("trade.sim.result.longest"), { streak: out.max }),
      fillTemplate(t("trade.sim.result.chance"), { share: out.share, length: displayNumber(checkLength, 0) }),
      fillTemplate(t("trade.sim.result.loss"), {
        streak: out.high,
        amount: symbol + displayNumber(loss, 2),
        percent: displayNumber(percent, 2),
      }),
      fillTemplate(t("trade.sim.runs-note"), { runs: displayNumber(RUN_COUNT, 0) }),
    ],
  };
}

const tileValue = (name: string): string =>
  document.querySelector(`.trade-sim-tile-${name} .trade-sim-tile-value`)?.textContent ?? "";

/**
 * Six checks, one per figure group. The longest-streak, chance and runs-note sentences are read from
 * `.trade-sim-results`. The median, the 95th percentile (high) and the loss are read from their own tiles in
 * `.trade-sim-tiles`; the fifth check reads the Typical deepest drop and the Bad-luck drop tiles, each the
 * drop percent with 1 decimal and the percent sign.
 */
function figuresShown(expected: Expected, language: Language = "en"): boolean[] {
  const dropTile = (percent: string): string => fillTemplate(text("trade.sim.tile.percent.value", language), { percent });
  return [
    tileValue("median") === expected.median,
    tileValue("high") === expected.high,
    resultsText().includes(expected.sentences[2]),
    resultsText().includes(expected.sentences[3]),
    tileValue("drop-typical") === dropTile(expected.typicalDrop) && tileValue("drop-bad") === dropTile(expected.badDrop),
    resultsText().includes(expected.sentences[5]),
  ];
}

describe("Simulator section: presence and order", () => {
  it("has no simulator section with an invalid position", () => {
    renderApp();
    edit("trade.field.stop", "");
    expect(document.querySelector(".trade-sim-section")).toBeNull();
    expect(document.body.textContent).not.toContain(text("trade.app.section.simulator"));
  });

  it("shows the prompt and no simulator control for the Starting_Example", () => {
    renderApp();
    expect(section().textContent).toContain(text("trade.sim.prompt"));
    expect(section().querySelector("input, select, button")).toBeNull();
    expect(controls(text("trade.sim.field.trades"))).toHaveLength(0);
    expect(controls(text("trade.sim.field.streak"))).toHaveLength(0);
    expect(buttonWith(text("trade.sim.run-again"))).toBeNull();
    expect(document.querySelector(".trade-sim-results")).toBeNull();
    expect(section().querySelector(".trade-field-error")).toBeNull();
  });

  it("shows the panel after a win rate is typed", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    expect(section().textContent).not.toContain(text("trade.sim.prompt"));
    expect(section().textContent).toContain(text("trade.sim.intro"));
    expect(control(text("trade.sim.field.trades")).value).toBe("100");
    expect(control(text("trade.sim.field.streak")).value).toBe("5");
    expect(runAgain().disabled).toBe(false);
    expect(document.querySelector(".trade-sim-results")).not.toBeNull();
  });

  it("puts the simulator section, the learn section and the edge section in that order", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    const pick = (selector: string): Element => {
      const found = document.querySelector(selector);
      if (found === null) throw new Error("missing " + selector);
      return found;
    };
    const sim = pick(".trade-sim-section");
    const learn = pick(".trade-learn-section");
    const edge = pick(".trade-edge-section");
    expect(precedes(sim, learn)).toBe(true);
    expect(precedes(learn, edge)).toBe(true);
  });

  it("has no fieldset in the simulator section and none around its inputs", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    expect(section().querySelector("fieldset")).toBeNull();
    for (const input of simInputs()) expect(input.closest("fieldset")).toBeNull();
    expect(runAgain().closest("fieldset")).toBeNull();
  });

  it("shows the four assumption texts", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    for (const key of [
      "trade.sim.assumption-independent",
      "trade.sim.assumption-fixed-size",
      "trade.edge.assumption-typed",
      "trade.sim.assumption-win-rate-step",
    ]) {
      expect(section().textContent).toContain(text(key));
    }
  });
});

describe("Simulator inputs", () => {
  it("reads Bengali digits typed into the two inputs as 0-9", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    // U+09EB U+09E6 is 50 and U+09E9 is 3.
    edit("trade.sim.field.trades", "\u09EB\u09E6");
    edit("trade.sim.field.streak", "\u09E9");
    expect(section().querySelector(".trade-field-error")).toBeNull();
    expect(figuresShown(expectedFigures("50", 0, 50, 3)).every(Boolean)).toBe(true);
  });

  it("shows the trades error next to its input and no result", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    edit("trade.sim.field.trades", "0");
    const message = fillTemplate(text("trade.sim.rule.trades-invalid"), { max: displayNumber(MAX_TRADES_PER_RUN, 0) });
    const input = control(text("trade.sim.field.trades"));
    const frame = input.closest(".trade-field") as Element;
    expect(frame.querySelector(".trade-field-error")?.textContent).toBe(message);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(input.getAttribute("aria-describedby") ?? "")?.textContent).toBe(message);
    expect(control(text("trade.sim.field.streak")).closest(".trade-field")?.querySelector(".trade-field-error")).toBeNull();
    expect(document.querySelector(".trade-sim-results")).toBeNull();
  });

  it("shows the streak error next to its input and no result", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    edit("trade.sim.field.streak", "101");
    const frame = control(text("trade.sim.field.streak")).closest(".trade-field") as Element;
    expect(frame.querySelector(".trade-field-error")?.textContent).toBe(text("trade.sim.rule.streak-invalid"));
    expect(control(text("trade.sim.field.trades")).closest(".trade-field")?.querySelector(".trade-field-error")).toBeNull();
    expect(document.querySelector(".trade-sim-results")).toBeNull();
  });

  it("shows both errors when both inputs are invalid, then the result when they are fixed", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    edit("trade.sim.field.trades", "2.5");
    edit("trade.sim.field.streak", "0");
    expect(stage().querySelectorAll(".trade-field-error")).toHaveLength(2);
    expect(document.querySelector(".trade-sim-results")).toBeNull();
    edit("trade.sim.field.trades", "100");
    edit("trade.sim.field.streak", "5");
    expect(stage().querySelector(".trade-field-error")).toBeNull();
    expect(document.querySelector(".trade-sim-results")).not.toBeNull();
  });
});

describe("Simulator figures", () => {
  it("equals a recomputation from the Streak_List and the page values", () => {
    // Win rate 50% is 5000 basis points. Seed counter 0 gives seedFor(0). 100 trades in each of
    // 2000 runs. The Streak_List is sorted; the median is the entry at rank 1000 and the high
    // value is the entry at rank 1900. The page values are the net stop loss N and the account A.
    //   loss = high x N,  percent = loss / A x 100,  share = hits x 100 / 2000.
    renderApp();
    edit("trade.edge.win-rate", "50");
    const expected = expectedFigures("50", 0, 100, 5);
    expect(figuresShown(expected)).toEqual([true, true, true, true, true, true]);
  });

  it("shows 0 streaks, a 0 share and a zero loss at a win rate of 100", () => {
    // Every trade wins, so every run has a longest streak of 0.
    // Median 0, high 0, max 0, share = 0 x 100 / 2000 = 0.
    // Every trade wins, so no balance falls below an earlier one: every run drops 0, so both drop percentiles are 0.
    renderApp();
    edit("trade.edge.win-rate", "100");
    expect(tileValue("median")).toBe(displayNumber(0, 0));
    expect(tileValue("high")).toBe(displayNumber(0, 0));
    expect(resultsText()).toContain(fillTemplate(text("trade.sim.result.longest"), { streak: displayNumber(0, 0) }));
    expect(resultsText()).toContain(
      fillTemplate(text("trade.sim.result.chance"), { share: displayNumber(0, 1), length: displayNumber(5, 0) }),
    );
    expect(tileValue("drop-typical")).toBe(fillTemplate(text("trade.sim.tile.percent.value"), { percent: displayNumber(0, 1) }));
    expect(tileValue("drop-bad")).toBe(fillTemplate(text("trade.sim.tile.percent.value"), { percent: displayNumber(0, 1) }));
  });

  it("shows every run at the full length and a 100 share at a win rate of 0", () => {
    // No trade wins, so each run's longest streak is 100 (the trades in a run).
    // Median 100, high 100, max 100, share = 2000 x 100 / 2000 = 100,
    // Every run loses all 100 trades at the stop, so each run falls from the account A to A - 100 x N, with N the net stop loss
    // from the page analysis. The drop is 100 x N / A x 100 percent, and 100 percent once A - 100 x N is zero or less.
    // All runs drop the same, so the typical drop and the bad-luck drop are equal.
    renderApp();
    edit("trade.edge.win-rate", "0");
    const analysis = readyAnalysis("0");
    const loss = 100 * analysis.position.netStopLoss;
    const drop = loss >= analysis.trade.account ? 100 : (loss / analysis.trade.account) * 100;
    expect(tileValue("median")).toBe(displayNumber(100, 0));
    expect(tileValue("high")).toBe(displayNumber(100, 0));
    expect(resultsText()).toContain(fillTemplate(text("trade.sim.result.longest"), { streak: displayNumber(100, 0) }));
    expect(resultsText()).toContain(
      fillTemplate(text("trade.sim.result.chance"), { share: displayNumber(100, 1), length: displayNumber(5, 0) }),
    );
    expect(tileValue("drop-typical")).toBe(fillTemplate(text("trade.sim.tile.percent.value"), { percent: displayNumber(drop, 1) }));
    expect(tileValue("drop-bad")).toBe(fillTemplate(text("trade.sim.tile.percent.value"), { percent: displayNumber(drop, 1) }));
  });

  it("follows a Check_Length change at once", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    edit("trade.sim.field.streak", "8");
    expect(figuresShown(expectedFigures("50", 0, 100, 8)).every(Boolean)).toBe(true);
  });

  it("changes the figures on Run again and returns them to the first values after the example reset", () => {
    const first = expectedFigures("50", 0, 100, 5);
    const second = expectedFigures("50", 1, 100, 5);
    // A case with different figures: the two lists must give different sentences.
    expect(second.sentences).not.toEqual(first.sentences);

    renderApp();
    edit("trade.edge.win-rate", "50");
    const before = resultsText();
    expect(figuresShown(first).every(Boolean)).toBe(true);
    fireEvent.click(runAgain());
    expect(figuresShown(second).every(Boolean)).toBe(true);
    expect(resultsText()).not.toBe(before);
    expect(control(text("trade.sim.field.trades")).value).toBe("100");

    fireEvent.click(mustButton(text("trade.example.reset")));
    expect(section().textContent).toContain(text("trade.sim.prompt"));
    edit("trade.edge.win-rate", "50");
    expect(figuresShown(first).every(Boolean)).toBe(true);
    expect(resultsText()).toBe(before);
  });

  it("keeps the figures, both inputs and the counter across a language change", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    edit("trade.sim.field.trades", "60");
    edit("trade.sim.field.streak", "4");
    fireEvent.click(runAgain());
    fireEvent.click(runAgain());
    const numbers = resultNumbers();
    expect(figuresShown(expectedFigures("50", 2, 60, 4)).every(Boolean)).toBe(true);

    fireEvent.click(languageButton("bn"));
    expect(control(text("trade.sim.field.trades", "bn")).value).toBe("60");
    expect(control(text("trade.sim.field.streak", "bn")).value).toBe("4");
    expect(resultNumbers()).toEqual(numbers);
    expect(figuresShown(expectedFigures("50", 2, 60, 4, "bn"), "bn").every(Boolean)).toBe(true);

    fireEvent.click(languageButton("en"));
    expect(resultNumbers()).toEqual(numbers);
    expect(figuresShown(expectedFigures("50", 2, 60, 4)).every(Boolean)).toBe(true);
  });
});

describe("Simulator learn lock", () => {
  const start = (): void => {
    fireEvent.click(mustButton(text("trade.learn.start")));
  };
  const leave = (): void => {
    fireEvent.click(mustButton(text("trade.learn.leave")));
  };
  const fieldset = (): HTMLFieldSetElement => document.querySelector("fieldset.trade-form") as HTMLFieldSetElement;

  function locked(): boolean[] {
    return [
      control(text("trade.sim.field.trades")).disabled,
      control(text("trade.sim.field.streak")).disabled,
      runAgain().disabled,
    ];
  }

  it("disables the two inputs and the button after Start and enables them after Leave", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    expect(locked()).toEqual([false, false, false]);
    start();
    expect(locked()).toEqual([true, true, true]);
    leave();
    expect(locked()).toEqual([false, false, false]);
  });

  it("enables them again after the problem ends", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    start();
    fireEvent.click(mustButton(text("ui.phase.next")));
    fireEvent.click(mustButton(text("ui.phase.next")));
    fireEvent.click(mustButton(text("ui.phase.start-practise")));
    expect(locked()).toEqual([true, true, true]);
    for (let i = 0; i < 20 && fieldset().disabled; i += 1) {
      const advance = buttonWith(text("ui.practise.advance"));
      if (advance !== null) {
        fireEvent.click(advance);
        continue;
      }
      const answer = control(text("ui.practise.answer-label"));
      fireEvent.change(answer, { target: { value: "0.001" } });
      const unit = document.querySelector<HTMLSelectElement>(".hh-select");
      if (unit === null) throw new Error("no unit select");
      fireEvent.change(unit, { target: { value: unit.options[1].value } });
      fireEvent.submit(answer.closest("form") as HTMLFormElement);
    }
    expect(fieldset().disabled).toBe(false);
    expect(locked()).toEqual([false, false, false]);
  });
});

describe("Simulator under learning mode hiding", () => {
  it("shows none of the hidden figure texts and shows the hidden label", () => {
    const analysis = readyAnalysis("50");
    const expected = expectedFigures("50", 0, 100, 5);
    const figureTexts = [
      expected.median,
      expected.high,
      expected.max,
      expected.share,
      displayNumber(RUN_COUNT, 0),
      displayNumber(5, 0),
    ];
    const label = text("trade.learn.hidden");
    const fmt = createFormatter(new Set(figureTexts), label);
    render(
      <SimulatorPanel
        analysis={analysis}
        tradesText="100"
        streakText="5"
        seedCounter={0}
        dispatch={vi.fn()}
        disabled={false}
        currencySymbol={text(CURRENCY_KEY[analysis.trade.profile])}
        fmt={fmt}
        t={(key) => text(key)}
      />,
    );
    const shown = (token: string): boolean =>
      new RegExp(`(^|[^0-9.,])${token.replace(/[.]/g, "\\.")}($|[^0-9]|\\.(?![0-9]))`).test(resultsText());
    for (const token of figureTexts) expect(shown(token)).toBe(false);
    expect(resultsText()).toContain(label);
    // The results now hold three sentences: longest (1 figure), chance (share and length) and runs note (runs) = 4 labels.
    expect(resultsText().split(label).length - 1).toBeGreaterThanOrEqual(4);
    // The removed median and 95th-percentile figures are each hidden in their own tile.
    for (const name of ["median", "high"]) expect(tileValue(name)).toBe(label);

    // Requirement 157: the drop tiles hide when the win size or the loss size is hidden, not when a streak figure is hidden.
    // Here only streak figures, the share and the counts are hidden, so neither drop text is in the hidden set
    // and both tiles still show their drop with 1 decimal and the percent sign.
    const dropTile = (percent: string): string => fillTemplate(text("trade.sim.tile.percent.value"), { percent });
    expect(figureTexts).not.toContain(expected.typicalDrop);
    expect(figureTexts).not.toContain(expected.badDrop);
    expect(tileValue("drop-typical")).toBe(dropTile(expected.typicalDrop));
    expect(tileValue("drop-bad")).toBe(dropTile(expected.badDrop));

    // With only the win size hidden (its text with 2 decimals is in the set), both tiles show the label alone.
    // The same holds with only the loss size hidden. A hidden size never leaves a percent sign or a drop figure.
    for (const sizeText of [
      displayNumber(analysis.position.netTargetProfit, MONEY_DECIMALS),
      displayNumber(analysis.position.netStopLoss, MONEY_DECIMALS),
    ]) {
      cleanup();
      render(
        <SimulatorPanel
          analysis={analysis}
          tradesText="100"
          streakText="5"
          seedCounter={0}
          dispatch={vi.fn()}
          disabled={false}
          currencySymbol={text(CURRENCY_KEY[analysis.trade.profile])}
          fmt={createFormatter(new Set([sizeText]), label)}
          t={(key) => text(key)}
        />,
      );
      expect(tileValue("drop-typical")).toBe(label);
      expect(tileValue("drop-bad")).toBe(label);
      expect(document.querySelector(".trade-sim-tiles")?.textContent).not.toContain(expected.typicalDrop);
    }
  });
});

describe("Simulator call count", () => {
  const calls = (): number => vi.mocked(simulateStreaks).mock.calls.length;

  it("makes no call while the Starting_Example has no win rate or the position is invalid", () => {
    renderApp();
    expect(calls()).toBe(0);
    edit("trade.field.stop", "");
    expect(calls()).toBe(0);
  });

  it("calls once for the first ready render", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    expect(calls()).toBe(1);
  });

  it("makes no new call after a change of account size, stop, target or Check_Length", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    expect(calls()).toBe(1);
    edit("trade.field.account", "3000");
    expect(calls()).toBe(1);
    edit("trade.field.stop", "95");
    expect(calls()).toBe(1);
    edit("trade.field.target", "106");
    expect(calls()).toBe(1);
    edit("trade.sim.field.streak", "8");
    expect(calls()).toBe(1);
  });

  it("makes no new call after a language change", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    fireEvent.click(languageButton("bn"));
    expect(calls()).toBe(1);
    fireEvent.click(languageButton("en"));
    expect(calls()).toBe(1);
  });

  it("makes one more call after a change of win rate, of Trades_Per_Run, and on Run again", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    expect(calls()).toBe(1);
    edit("trade.edge.win-rate", "60");
    expect(calls()).toBe(2);
    edit("trade.sim.field.trades", "60");
    expect(calls()).toBe(3);
    fireEvent.click(runAgain());
    expect(calls()).toBe(4);
  });

  it("makes no call while a simulator input error exists", () => {
    renderApp();
    edit("trade.edge.win-rate", "50");
    expect(calls()).toBe(1);
    edit("trade.sim.field.trades", "0");
    expect(calls()).toBe(1);
    edit("trade.sim.field.streak", "0");
    expect(calls()).toBe(1);
  });
});
