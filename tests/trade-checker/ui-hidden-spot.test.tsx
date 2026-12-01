// @vitest-environment jsdom
// Every place that writes a formatted number puts the shared hidden class on the element that holds the hidden label,
// and only there. A visible number never gets the class.
import { readFileSync } from "node:fs";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { CURRENCY_KEY } from "../../apps/trade-checker/src/currency";
import type { WarningResult } from "../../apps/trade-checker/src/warnings";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { BreakEvenPanel } from "../../apps/trade-checker/ui/break-even-panel";
import { ChargeSummary } from "../../apps/trade-checker/ui/charge-summary";
import { ChargesTable } from "../../apps/trade-checker/ui/charges-table";
import { ChecksList } from "../../apps/trade-checker/ui/checks-list";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { EdgePanel } from "../../apps/trade-checker/ui/edge-panel";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { sentenceFor } from "../../apps/trade-checker/ui/hidden-answer";
import { OutputsPanel } from "../../apps/trade-checker/ui/outputs-panel";
import { PriceLadder } from "../../apps/trade-checker/ui/price-ladder";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { SimStage } from "../../apps/trade-checker/ui/sim-stage";
import { StreakTiles } from "../../apps/trade-checker/ui/streak-figures";
import { Tiles } from "../../apps/trade-checker/ui/tiles";
import { VerdictCard } from "../../apps/trade-checker/ui/verdict-card";
import { WarningsPanel } from "../../apps/trade-checker/ui/warnings-panel";

afterEach(cleanup);

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const HIDDEN = t("trade.learn.hidden");
const hideAll = createFormatter({ has: () => true } as unknown as ReadonlySet<string>, HIDDEN);
const showAll = createFormatter({ has: () => false } as unknown as ReadonlySet<string>, HIDDEN);

const analysis = analyseTrade(toRaw({ ...initialForm(), touched: true, winRate: "40" }));
if (analysis.kind !== "ready") throw new Error("the default trade is not ready");
const ready = analysis;
const symbol = t(CURRENCY_KEY[ready.trade.profile]);

/** The hidden class marks every number element of the container when all numbers are hidden, and none when they are shown. */
function expectMarked(draw: (fmt: typeof hideAll) => ReactElement, selector: string): void {
  const hidden = render(draw(hideAll)).container;
  const hiddenNodes = Array.from(hidden.querySelectorAll(selector));
  expect(hiddenNodes.length).toBeGreaterThan(0);
  for (const node of hiddenNodes) {
    expect(node.classList.contains("trade-hidden")).toBe(true);
    expect(node.textContent).toContain(HIDDEN);
  }
  cleanup();
  const shown = render(draw(showAll)).container;
  const shownNodes = Array.from(shown.querySelectorAll(selector));
  expect(shownNodes.length).toBeGreaterThan(0);
  for (const node of shownNodes) {
    expect(node.classList.contains("trade-hidden")).toBe(false);
  }
}

describe("Hidden_Spot class in every place that writes fmt output (Requirement 179)", () => {
  it("Check tiles", () => {
    expectMarked(
      (fmt) => <Tiles position={ready.position} breakEven={ready.breakEven} buyPrice={ready.trade.buyPrice} currencySymbol={symbol} fmt={fmt} t={t} />,
      ".trade-tile-value .trade-number, .trade-tile-note .trade-number",
    );
  });

  it("Check tile percent note, a hidden label alone with the class on the note", () => {
    const hidden = render(
      <Tiles position={ready.position} breakEven={ready.breakEven} buyPrice={ready.trade.buyPrice} currencySymbol={symbol} fmt={hideAll} t={t} />,
    ).container;
    const note = hidden.querySelector(".trade-tile-percent");
    expect(note?.textContent).toBe(HIDDEN);
    expect(note?.classList.contains("trade-hidden")).toBe(true);
  });

  it("Outputs", () => {
    expectMarked(
      (fmt) => <OutputsPanel position={ready.position} currencySymbol={symbol} fmt={fmt} t={t} />,
      ".trade-output-row .trade-number",
    );
  });

  it("Charges and the charge summary", () => {
    expectMarked(
      (fmt) => <ChargesTable captionKey="trade.output.charges-at-target" side={ready.position.atTarget} currencySymbol={symbol} fmt={fmt} t={t} />,
      ".trade-number",
    );
    cleanup();
    expectMarked(
      (fmt) => (
        <ChargeSummary atTarget={ready.position.atTarget} atStop={ready.position.atStop} currencySymbol={symbol} fmt={fmt} headingId="charges" t={t} />
      ),
      ".trade-number",
    );
  });

  it("Break-even price and win rate", () => {
    expectMarked(
      (fmt) => (
        <BreakEvenPanel profile={ready.trade.profile} breakEven={ready.breakEven} winRate={ready.breakEvenWinRate} currencySymbol={symbol} fmt={fmt} t={t} />
      ),
      ".trade-number",
    );
  });

  it("Edge", () => {
    expectMarked(
      (fmt) => <EdgePanel winRateText="40" winRateError={null} edge={ready.edge} currencySymbol={symbol} dispatch={vi.fn()} fmt={fmt} t={t} />,
      ".trade-edge-value .trade-number",
    );
  });

  it("Price ladder", () => {
    expectMarked(
      (fmt) => (
        <PriceLadder
          position={ready.position}
          breakEven={ready.breakEven}
          buyPrice={ready.trade.buyPrice}
          target={ready.trade.target}
          stop={ready.trade.stop}
          currencySymbol={symbol}
          fmt={fmt}
          t={t}
        />
      ),
      ".trade-number",
    );
  });

  it("Simulate Stage money rows", () => {
    expectMarked(
      (fmt) => (
        <SimStage
          analysis={ready}
          winRateText="40"
          winRateError={null}
          tradesText="100"
          streakText="5"
          dispatch={vi.fn()}
          disabled={false}
          currencySymbol={symbol}
          fmt={fmt}
          t={t}
          shown
        />
      ),
      ".trade-sim-fact .trade-number, .trade-sim-risk-value",
    );
  });

  it("Simulate tiles", () => {
    expectMarked(
      (fmt) => (
        <StreakTiles
          summary={{ median: 3, high: 7, max: 9 } as never}
          drops={[10, 20, 30]}
          netTargetProfit={ready.position.netTargetProfit}
          netStopLoss={ready.position.netStopLoss}
          account={ready.trade.account}
          currencySymbol={symbol}
          fmt={fmt}
          t={t}
        />
      ),
      ".trade-sim-tile-value .trade-number",
    );
  });

  // Hand-worked: one fired check with observed 3, limit 2. The value text is "Hidden / 2.00%", and the value element carries the class.
  const FIRED: readonly WarningResult[] = [
    { id: "risk-of-account", fired: true, observed: 3, threshold: 2 },
    { id: "reward-multiple", fired: true, observed: 1.5, threshold: 2 },
  ];

  it("Checks list values", () => {
    expectMarked((fmt) => <ChecksList warnings={FIRED} fmt={fmt} t={t} />, ".trade-check-value");
  });

  it("Verdict card headline and stone text carry the label with no percent sign or R after it", () => {
    render(<VerdictCard warnings={FIRED} fmt={hideAll} t={t} />);
    const headline = document.querySelector(".trade-verdict-headline")?.textContent ?? "";
    // Main warning is risk-of-account: "This trade risks Hidden of the account. Warning limit: 2.00%."
    expect(headline).toContain(`risks ${HIDDEN} of the account`);
    expect(headline).not.toContain(HIDDEN + "%");
    cleanup();
    render(<WarningsPanel warnings={FIRED} fmt={hideAll} t={t} />);
    // The other fired warning is the reward: "After costs, the target pays Hidden. This warning appears below 2.00R."
    const stone = document.querySelector(".trade-tombstones li")?.textContent ?? "";
    expect(stone).toContain(`the target pays ${HIDDEN}.`);
    expect(stone).not.toContain(HIDDEN + "R");
    cleanup();
    render(<VerdictCard warnings={FIRED} fmt={showAll} t={t} />);
    expect(document.querySelector(".trade-verdict-headline")?.textContent).toContain("risks 3.00% of the account");
  });

  it("sentenceFor leaves a visible value's unit in place and drops it only while hidden", () => {
    // "{observed}%" with the value hidden becomes "{observed}"; with the value shown it is unchanged.
    expect(sentenceFor("risks {observed}% of", "observed", true)).toBe("risks {observed} of");
    expect(sentenceFor("pays {observed}R.", "observed", true)).toBe("pays {observed}.");
    expect(sentenceFor("risks {observed}% of", "observed", false)).toBe("risks {observed}% of");
  });
});

describe("hidden class CSS (Requirement 179.2, 179.6)", () => {
  const css = readFileSync("apps/trade-checker/ui/trade-checker.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const block = (selector: string): string => {
    for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (match[1].split(",").map((s) => s.trim()).includes(selector)) return match[2];
    }
    return "";
  };

  it("wraps and is small", () => {
    // A 6-character label at 0.8125rem (13px) is about 6 x 8 = 48px wide, so it fits and wraps inside a 10.625rem (170px)
    // tile at 360px. The rule: normal white space, break anywhere, size at most 0.875rem (14px).
    const body = block(".trade-hidden");
    expect(body).toMatch(/white-space:\s*normal/);
    expect(body).toMatch(/overflow-wrap:\s*anywhere/);
    const size = /font-size:\s*([\d.]+)rem/.exec(body);
    expect(Number(size?.[1])).toBeLessThanOrEqual(0.875);
  });

  it("beats the one-line rules of the ladder and the Checks list", () => {
    expect(block(".trade-ladder-rung .trade-number.trade-hidden")).toMatch(/white-space:\s*normal/);
    expect(block(".trade-check > .trade-check-value.trade-hidden")).toMatch(/white-space:\s*normal/);
  });
});
