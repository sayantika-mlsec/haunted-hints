// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { ChecksList } from "../../apps/trade-checker/ui/checks-list";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { WARNING_IDS } from "../../apps/trade-checker/src/trade-types";
import type { WarningResult } from "../../apps/trade-checker/src/warnings";

afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const fmt = createFormatter(new Set(), "");

// Hand-worked example (taken from the warning results, nothing recomputed here):
//   size 30% of the account, limit 50%      -> not fired, Pass
//   loss at stop 3% of the account, limit 2% -> fired, Fail
//   reward after costs 1.5R, limit 2R        -> fired, Fail (the user's own threshold, not a fixed 2)
//   costs vs 1R 12%, limit 25%               -> not fired, Pass
//   costs vs target profit 30%, limit 20%    -> fired, Fail
const warnings: readonly WarningResult[] = [
  { id: "risk-of-account", fired: true, observed: 3, threshold: 2 },
  { id: "cost-of-target-profit", fired: true, observed: 30, threshold: 20 },
  { id: "reward-multiple", fired: true, observed: 1.5, threshold: 2 },
  { id: "size-of-account", fired: false, observed: 30, threshold: 50 },
  { id: "cost-of-risk", fired: false, observed: 12, threshold: 25 },
];

function row(id: string): string {
  return document.querySelector(`.trade-check-${id}`)?.textContent ?? "";
}

describe("ChecksList", () => {
  it("shows five named rows, each with its value, its limit and a pass or fail mark in text", () => {
    render(<ChecksList warnings={warnings} fmt={fmt} t={t} />);
    expect(document.querySelectorAll(".trade-check-name")).toHaveLength(5);
    expect(row("size-of-account")).toBe("Position size 30.00% at most 50.00% Pass");
    expect(row("risk-of-account")).toBe("Loss at stop, before costs 3.00% at most 2.00% Fail"); // label = "Loss at stop" + ", before costs"
    expect(row("reward-multiple")).toBe("Reward after costs 1.50R at least 2.00R Fail");
    expect(row("cost-of-risk")).toBe("Costs vs 1R 12.00% at most 25.00% Pass");
    expect(row("cost-of-target-profit")).toBe("Costs vs target profit 30.00% at most 20.00% Fail");
  });

  it("uses the user's own threshold as the reward limit", () => {
    const custom = warnings.map((w) => (w.id === "reward-multiple" ? { ...w, threshold: 3 } : w));
    render(<ChecksList warnings={custom} fmt={fmt} t={t} />);
    expect(row("reward-multiple")).toContain("1.50R at least 3.00R");
  });

  it("hides the R rows when the stop is too tight", () => {
    render(<ChecksList warnings={warnings} fmt={fmt} stopTooTight t={t} />);
    expect(document.querySelectorAll(".trade-check-name")).toHaveLength(3);
    expect(document.querySelector(".trade-check-reward-multiple")).toBeNull();
    expect(document.querySelector(".trade-check-cost-of-risk")).toBeNull();
    expect(document.body.textContent).not.toMatch(/\d R\b|\dR\b/);
  });

  it("shows the hidden-answer placeholder instead of a hidden value", () => {
    const hiddenFmt = createFormatter(new Set([displayNumber(30, 2)]), t("trade.learn.hidden"));
    render(<ChecksList warnings={warnings} fmt={hiddenFmt} t={t} />);
    expect(row("size-of-account")).toContain(t("trade.learn.hidden"));
    expect(row("size-of-account")).not.toContain("30.00");
  });

  it("shows a hidden percent value alone, with no % after it, and keeps the limit's unit", () => {
    const hiddenFmt = createFormatter(new Set([displayNumber(30, 2)]), t("trade.learn.hidden"));
    render(<ChecksList warnings={warnings} fmt={hiddenFmt} t={t} />);
    // The hidden value is the placeholder, then the user's limit 50.00% (the Pass mark is unchanged).
    expect(row("size-of-account")).toBe(`Position size ${t("trade.learn.hidden")} at most 50.00% Pass`);
  });

  it("shows a hidden reward value alone, with no R after it, and keeps the limit's unit", () => {
    const hiddenFmt = createFormatter(new Set([displayNumber(1.5, 2)]), t("trade.learn.hidden"));
    render(<ChecksList warnings={warnings} fmt={hiddenFmt} t={t} />);
    expect(row("reward-multiple")).toBe(`Reward after costs ${t("trade.learn.hidden")} at least 2.00R Fail`);
  });

  it("keeps the verdict's behaviour: the mark is not hidden when the value is hidden", () => {
    // The verdict (WarningsPanel) hides only numbers, not which warnings fired, so the mark stays.
    const hiddenFmt = createFormatter(new Set([displayNumber(3, 2)]), t("trade.learn.hidden"));
    render(<ChecksList warnings={warnings} fmt={hiddenFmt} t={t} />);
    expect(row("risk-of-account")).toContain("Fail");
  });

  it("lists the rows in WARNING_IDS order, like the verdict", () => {
    render(<ChecksList warnings={warnings} fmt={fmt} t={t} />);
    const ids = Array.from(document.querySelectorAll(".trade-check")).map((el) =>
      el.className.replace("trade-check trade-check-", ""),
    );
    expect(ids).toEqual([...WARNING_IDS]);
  });

  it("uses the same names as the Tombstones", () => {
    render(<ChecksList warnings={warnings} fmt={fmt} t={t} />);
    const names = Array.from(document.querySelectorAll(".trade-check-name")).map((el) => el.textContent);
    expect(names).toEqual(WARNING_IDS.map((id) => t("trade.verdict.name." + id)));
    expect(t("trade.verdict.name.risk-of-account")).toBe("Loss at stop, before costs");
  });
});
