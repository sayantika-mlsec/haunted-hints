// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { VerdictCard } from "../../apps/trade-checker/ui/verdict-card";
import { WarningsPanel } from "../../apps/trade-checker/ui/warnings-panel";
import { fillTemplate } from "../../apps/trade-checker/src/learn/templates";
import { WARNING_IDS, type WarningId } from "../../apps/trade-checker/src/trade-types";
import type { WarningResult } from "../../apps/trade-checker/src/warnings";

// Requirement 136: the Verdict_Card, read from the markup.
afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const fmt = (n: number): string => n.toFixed(2);

const VALUES: Record<WarningId, { observed: number; threshold: number }> = {
  "risk-of-account": { observed: 2.4, threshold: 2 },
  "cost-of-target-profit": { observed: 37.62, threshold: 20 },
  "reward-multiple": { observed: 0.62, threshold: 2 },
  "size-of-account": { observed: 60, threshold: 50 },
  "cost-of-risk": { observed: 37.42, threshold: 25 },
};

/** Every warning in the given order, fired when its id is in `fired`. */
function make(fired: readonly WarningId[], order: readonly WarningId[] = WARNING_IDS): WarningResult[] {
  return order.map((id) => ({ id, fired: fired.includes(id), ...VALUES[id] }));
}

function renderBoth(warnings: WarningResult[], stopTooTight = false): void {
  render(
    <>
      <VerdictCard warnings={warnings} fmt={fmt} stopTooTight={stopTooTight} t={t} />
      <WarningsPanel warnings={warnings} fmt={fmt} stopTooTight={stopTooTight} t={t} />
    </>,
  );
}

const stoneCount = (): number =>
  document.querySelectorAll(".trade-verdict-card.trade-tombstone, ul.trade-tombstones > li").length;
const card = (): HTMLElement => document.querySelector(".trade-verdict-card") as HTMLElement;

describe("Verdict_Card markup (Requirement 136)", () => {
  it("is a live region holding the aria-hidden empty mark, then the text column in order eyebrow, headline, body", () => {
    renderBoth(make(["risk-of-account", "size-of-account"]));
    const el = card();
    expect(el.tagName).toBe("DIV");
    expect(el.getAttribute("role")).toBe("status");
    expect(el.classList.contains("trade-tombstone")).toBe(true);
    const [mark, text] = Array.from(el.children);
    expect(mark?.className).toBe("trade-tombstone-mark");
    expect(mark?.getAttribute("aria-hidden")).toBe("true");
    expect(mark?.childNodes).toHaveLength(0);
    expect(text?.className).toBe("trade-verdict-text");
    expect(Array.from(text?.children ?? []).map((c) => c.className)).toEqual([
      "trade-verdict",
      "trade-verdict-headline",
      "trade-verdict-body",
    ]);
    expect(el.children).toHaveLength(2);
  });

  it("puts the existing explanation text in the headline and the name and main marker in the body", () => {
    renderBoth(make(["risk-of-account", "size-of-account"]));
    const headline = document.querySelector(".trade-verdict-headline");
    // Before: the full sentence with both full stops. After: two lines, each without its final full stop.
    expect(headline?.textContent).toBe(
      fillTemplate(t("trade.warning.risk-of-account"), { observed: "2.40", threshold: "2.00" }).replace(". Warning limit: 2.00%.", " Warning limit: 2.00%").replace(/\.$/, ""),
    );
    const body = document.querySelector(".trade-verdict-body");
    expect(body?.querySelector(".trade-tombstone-name")?.textContent).toBe(t("trade.verdict.name.risk-of-account"));
    expect(body?.querySelector(".trade-tombstone-main")?.textContent).toBe(t("trade.verdict.main"));
    // Before: name then marker. After: the marker first, then the name.
    expect(body?.textContent).toBe(t("trade.verdict.main") + " " + t("trade.verdict.name.risk-of-account"));
  });

  it("shows only the eyebrow, with no stone class, no mark, no headline and no list, when nothing fired", () => {
    renderBoth(make([]));
    const el = card();
    expect(el.getAttribute("role")).toBe("status");
    expect(el.classList.contains("trade-tombstone")).toBe(false);
    expect(el.querySelector(".trade-tombstone-mark")).toBeNull();
    expect(el.querySelector(".trade-verdict-headline")).toBeNull();
    expect(el.querySelector(".trade-verdict-body")).toBeNull();
    expect(el.querySelector(".trade-verdict")?.textContent).toBe("Warnings: 0 Checks passed: 5");
    expect(document.querySelector("ul.trade-tombstones")).toBeNull();
    expect(stoneCount()).toBe(0);
  });

  it("shows the card and no list when one warning fired", () => {
    renderBoth(make(["cost-of-risk"]));
    expect(card().classList.contains("trade-tombstone")).toBe(true);
    expect(document.querySelector("ul.trade-tombstones")).toBeNull();
    expect(stoneCount()).toBe(1);
    expect(document.querySelector(".trade-verdict")?.textContent).toBe("Warnings: 1 Checks passed: 4");
  });

  it("keeps the existing verdict and shows no R figure while the stop is too tight", () => {
    // Reward and costs-vs-risk are R figures, so they are not shown. Three warnings stay: fired 1 (size), passed 3 - 1 = 2.
    renderBoth(make(["reward-multiple", "cost-of-risk", "size-of-account"]), true);
    expect(document.querySelector(".trade-verdict")?.textContent).toBe("Warnings: 1 Checks passed: 2");
    expect(document.querySelector(".trade-verdict-headline")?.textContent).toContain("60.00");
    expect(card().textContent).not.toContain("0.62");
    expect(card().textContent).not.toContain("37.42");
    expect(stoneCount()).toBe(1);
  });

  it("makes the main warning the first fired one in WARNING_IDS order, whatever the input order", () => {
    const reversed = [...WARNING_IDS].reverse();
    renderBoth(make(["size-of-account", "reward-multiple", "risk-of-account"], reversed));
    expect(document.querySelector(".trade-verdict-headline")?.textContent).toContain("2.40");
    const names = Array.from(document.querySelectorAll(".trade-tombstone-name")).map((e) => e.textContent);
    expect(names).toEqual([
      t("trade.verdict.name.risk-of-account"),
      t("trade.verdict.name.reward-multiple"),
      t("trade.verdict.name.size-of-account"),
    ]);
    // The main marker shows once, in the card.
    expect(document.querySelectorAll(".trade-tombstone-main")).toHaveLength(1);
    expect(card().querySelector(".trade-tombstone-main")).not.toBeNull();
  });

  it("counts the card plus the list stones as the fired count, from 0 to 5", () => {
    for (let n = 0; n <= WARNING_IDS.length; n += 1) {
      renderBoth(make(WARNING_IDS.slice(0, n)));
      expect(stoneCount(), "fired " + String(n)).toBe(n);
      cleanup();
    }
  });
});
