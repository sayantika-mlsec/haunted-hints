// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { ChargeSummary } from "../../apps/trade-checker/ui/charge-summary";
import { ChecksList } from "../../apps/trade-checker/ui/checks-list";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import type { CostSide } from "../../apps/trade-checker/src/position";
import type { WarningResult } from "../../apps/trade-checker/src/warnings";
import { contrastRatio, cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

afterEach(cleanup);

const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);
const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

/** The declarations of the rule whose selector is exactly `selector`. */
function rule(selector: string): Map<string, string> {
  const found = blocks.find((b) => b.selector === selector && b.media === null);
  if (found === undefined) throw new Error("no rule " + selector);
  return new Map(declarationsOf(found.body));
}
const FAIL_ROW = ".trade-check:has(> .trade-check-mark.trade-check-fail)";
const PASS_ROW = ".trade-check:has(> .trade-check-mark.trade-check-pass)";

describe("Checks panel colours", () => {
  it("shows a failing mark, name and Yours value in the chart loss red", () => {
    expect(rule(".trade-check-mark.trade-check-fail").get("color")).toBe("var(--hh-chart-loss)");
    expect(rule(FAIL_ROW + " > .trade-check-name").get("color")).toBe("var(--hh-chart-loss)");
    expect(rule(FAIL_ROW + " > .trade-check-value:not(.trade-hidden)").get("color")).toBe("var(--hh-chart-loss)");
    expect(rule(".trade-checks-panel").get("--hh-chart-loss")).toBe("#ff4d4d");
  });
  it("shows a passing mark, name and Yours value in the correct green", () => {
    expect(rule(".trade-check-mark.trade-check-pass").get("color")).toBe("var(--hh-color-correct)");
    expect(rule(PASS_ROW + " > .trade-check-name").get("color")).toBe("var(--hh-color-correct)");
    expect(rule(PASS_ROW + " > .trade-check-value:not(.trade-hidden)").get("color")).toBe("var(--hh-color-correct)");
  });
  it("leaves a hidden label with its own style", () => {
    // The colour rules skip .trade-hidden, and the hidden rule sets no colour.
    const hidden = blocks.find((b) => b.selector.split(",").map((s) => s.trim()).includes(".trade-check > .trade-check-value.trade-hidden"));
    expect(hidden).toBeDefined();
    expect(new Map(declarationsOf(hidden!.body)).has("color")).toBe(false);
  });
  it("keeps 4.5 to 1 for both colours on the panel colour", () => {
    // Red #ff4d4d on #1c1530: (0.271 + 0.05) / (0.00997 + 0.05) = 5.35. The green is lighter still.
    const panel = "#1c1530";
    expect(contrastRatio("#ff4d4d", panel)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#7ee0b5", panel)).toBeGreaterThanOrEqual(4.5);
  });
  it("marks the rows in the markup, with a hidden value keeping its hidden class", () => {
    const warnings = [
      { id: "risk-of-account", fired: true, observed: 3, threshold: 2 },
      { id: "size-of-account", fired: false, observed: 30, threshold: 50 },
    ] as unknown as WarningResult[];
    render(<ChecksList warnings={warnings} fmt={createFormatter(new Set(["30.00"]), t("trade.learn.hidden"))} t={t} />);
    expect(document.querySelector(".trade-check-risk-of-account > .trade-check-fail")).not.toBeNull();
    expect(document.querySelector(".trade-check-size-of-account > .trade-check-pass")).not.toBeNull();
    expect(document.querySelector(".trade-check-size-of-account > .trade-check-value")?.classList.contains("trade-hidden")).toBe(true);
    expect(document.querySelector(".trade-check-risk-of-account > .trade-check-value")?.classList.contains("trade-hidden")).toBe(false);
  });
});

describe("Charges box in the Checks panel", () => {
  const side = { buySideTotal: 1.42, sellSideTotal: 16.64, roundTripTotal: 18.06 } as unknown as CostSide;
  it("holds the heading, the table and the details link in one box", () => {
    render(<ChargeSummary atTarget={side} atStop={side} currencySymbol="₹" fmt={createFormatter(new Set(), "")} headingId="h" t={t} />);
    const box = document.querySelector(".trade-charge-summary");
    expect(box?.querySelector("table > caption")?.textContent).toBe("Charges (fees and taxes)");
    expect(box?.querySelector("table")).not.toBeNull();
    expect(box?.querySelector("a.trade-charge-summary-link")).not.toBeNull();
  });
  it("has a border, the stage background, padding and clear space above", () => {
    const box = rule(".trade-charge-summary");
    expect(box.get("background")).toBe("var(--hh-color-stage)");
    expect(box.get("border")).toMatch(/solid/);
    expect(box.get("padding")).toBe("0.75rem");
    expect(box.get("box-sizing")).toBe("border-box");
    // The checks list above it ends 1rem clear, and the box is pushed down by an automatic top margin.
    expect(box.get("margin-block")).toBe("auto 0");
    expect(rule(".trade-checks-panel > .trade-checks-list").get("margin-block-end")).toBe("1rem");
  });
  it("styles its heading like the Checks title", () => {
    const title = rule(".trade-checks-title");
    const heading = rule(".trade-charge-summary-caption");
    expect(heading.get("font-size")).toBe(title.get("font-size"));
    expect(heading.get("color")).toBe(title.get("color"));
    // The title is an h2 with no weight of its own, so it is bold.
    expect(title.has("font-weight")).toBe(false);
    expect(heading.get("font-weight")).toBe("bold");
  });
  it("keeps the muted heading colour at 4.5 to 1 on the stage colour", () => {
    expect(contrastRatio("#b6a9cc", "#0b0813")).toBeGreaterThanOrEqual(4.5);
  });
});
