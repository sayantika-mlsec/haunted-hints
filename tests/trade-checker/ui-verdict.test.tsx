// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { WarningsPanel } from "../../apps/trade-checker/ui/warnings-panel";
import { VerdictCard } from "../../apps/trade-checker/ui/verdict-card";
import type { WarningResult } from "../../apps/trade-checker/src/warnings";

afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const fmt = (n: number): string => n.toFixed(2);

// The Verdict_Card is its own element above the list. Both are rendered here, as the app does.
function renderBoth(warnings: WarningResult[]): void {
  render(
    <>
      <VerdictCard warnings={warnings} fmt={fmt} t={t} />
      <WarningsPanel warnings={warnings} fmt={fmt} t={t} />
    </>,
  );
}

// The stones in document order: the card (only while a warning fired) and then the list items.
// A stone's text is the headline, a space and the body, without the verdict count line.
const stoneText = (el: Element): string => {
  if (el.tagName === "LI") return el.textContent ?? "";
  const [, headline, body] = Array.from(el.lastElementChild?.children ?? []);
  return (headline?.textContent ?? "") + " " + (body?.textContent ?? "");
};
const stones = (): string[] =>
  Array.from(document.querySelectorAll(".trade-verdict-card.trade-tombstone, ul.trade-tombstones > li")).map(stoneText);

describe("WarningsPanel verdict line and Tombstone order", () => {
  it("shows the counts and puts the first fired warning in WARNING_IDS order first", () => {
    // Five checks, two fired (size-of-account and risk-of-account), so 5 - 2 = 3 passed.
    // WARNING_IDS order puts risk-of-account before size-of-account, whatever the input order.
    const warnings: WarningResult[] = [
      { id: "size-of-account", fired: true, observed: 60, threshold: 50 },
      { id: "cost-of-risk", fired: false, observed: 10, threshold: 25 },
      { id: "reward-multiple", fired: false, observed: 3, threshold: 2 },
      { id: "cost-of-target-profit", fired: false, observed: 5, threshold: 20 },
      { id: "risk-of-account", fired: true, observed: 2.4, threshold: 2 },
    ];
    renderBoth(warnings);
    const verdict = document.querySelector(".trade-verdict")?.textContent;
    expect(verdict).toBe("Warnings fired: 2. Checks passed: 3.");
    const list = stones();
    expect(list).toHaveLength(2);
    expect(list[0]).toContain("2.40");
    expect(list[0]).toContain("2.00");
    expect(list[0]).toContain(t("trade.verdict.main"));
    expect(list[1]).toContain("60.00");
    expect(list[1]).not.toContain(t("trade.verdict.main"));
    // Each stone also carries its own text name, so it differs by text and not only by colour.
    expect(list[0]).toContain(t("trade.verdict.name.risk-of-account"));
    expect(list[1]).toContain(t("trade.verdict.name.size-of-account"));
  });

  it("states the passed count and shows no Tombstone when nothing fired", () => {
    // Five checks, none fired, so 5 - 0 = 5 passed.
    const warnings: WarningResult[] = [
      { id: "risk-of-account", fired: false, observed: 1, threshold: 2 },
      { id: "cost-of-target-profit", fired: false, observed: 5, threshold: 20 },
      { id: "reward-multiple", fired: false, observed: 3, threshold: 2 },
      { id: "size-of-account", fired: false, observed: 20, threshold: 50 },
      { id: "cost-of-risk", fired: false, observed: 10, threshold: 25 },
    ];
    renderBoth(warnings);
    expect(document.querySelector(".trade-verdict")?.textContent).toBe("Warnings fired: 0. Checks passed: 5.");
    expect(document.querySelector("ul.trade-tombstones")).toBeNull();
  });
});
