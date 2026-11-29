// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { displayNumber, translate } from "skeleton";
import enJson from "../../apps/trade-checker/i18n/en.json";
import bnJson from "../../apps/trade-checker/i18n/bn.json";
import type { CostSide } from "../../apps/trade-checker/src/position";
import { ChargeSummary } from "../../apps/trade-checker/ui/charge-summary";
import { ChargesTable } from "../../apps/trade-checker/ui/charges-table";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 11.17, change 1: the charge summary at the bottom of the Checks panel.
afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const tBn = (key: string): string => translate(STATIC_CATALOGUES, key, "bn");
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);

// Hand-worked fixture. At the target: buy side 12.34 + sell side 5.67 = round trip 18.01.
// At the stop: buy side 12.34 + sell side 6.78 = round trip 19.12.
// The summary shows these three totals for each exit. It adds nothing itself.
const atTarget = { lines: [], buySideTotal: 12.34, sellSideTotal: 5.67, roundTripTotal: 18.01 } as unknown as CostSide;
const atStop = { lines: [], buySideTotal: 12.34, sellSideTotal: 6.78, roundTripTotal: 19.12 } as unknown as CostSide;
const plain = createFormatter(new Set(), t("trade.learn.hidden"));

function summaryCells(root: ParentNode): string[][] {
  return Array.from(root.querySelectorAll(".trade-charge-summary-table tbody tr"), (row) =>
    Array.from(row.children, (cell) => cell.textContent ?? ""),
  );
}

describe("ChargeSummary values", () => {
  it("shows the buy-side, sell-side and round-trip totals at the target and at the stop", () => {
    render(<ChargeSummary atTarget={atTarget} atStop={atStop} currencySymbol="₹" fmt={plain} headingId="h" t={t} />);
    expect(Array.from(document.querySelectorAll("thead th"), (c) => c.textContent)).toEqual(["At target", "At stop"]);
    expect(summaryCells(document)).toEqual([
      [t("trade.total.buy-side"), "₹12.34", "₹12.34"],
      [t("trade.total.sell-side"), "₹5.67", "₹6.78"],
      [t("trade.total.round-trip"), "₹18.01", "₹19.12"],
    ]);
  });

  it("shows the same text as the totals of the two ChargesTables, for the same formatter and currency", () => {
    const { container } = render(
      <>
        <ChargeSummary atTarget={atTarget} atStop={atStop} currencySymbol="$" fmt={plain} headingId="h" t={t} />
        <ChargesTable captionKey="trade.output.charges-at-target" side={atTarget} currencySymbol="$" fmt={plain} t={t} />
        <ChargesTable captionKey="trade.output.charges-at-stop" side={atStop} currencySymbol="$" fmt={plain} t={t} />
      </>,
    );
    const [targetTable, stopTable] = Array.from(container.querySelectorAll("table.trade-charges"));
    const totals = (table: Element | undefined): string[] =>
      Array.from(table?.querySelectorAll(".trade-charge-total td") ?? [], (c) => c.innerHTML);
    const rows = Array.from(container.querySelectorAll(".trade-charge-summary-table tbody tr"));
    expect(rows).toHaveLength(3);
    // Same markup, not only the same text: the symbol, the sign and the number are in the same elements.
    expect(rows.map((r) => r.children[1]?.innerHTML)).toEqual(totals(targetTable));
    expect(rows.map((r) => r.children[2]?.innerHTML)).toEqual(totals(stopTable));
  });

  it("follows the hidden-answer rule: a hidden total shows the placeholder and no currency symbol", () => {
    const hidden = createFormatter(new Set([displayNumber(5.67, 2), displayNumber(19.12, 2)]), t("trade.learn.hidden"));
    render(<ChargeSummary atTarget={atTarget} atStop={atStop} currencySymbol="₹" fmt={hidden} headingId="h" t={t} />);
    const placeholder = t("trade.learn.hidden");
    expect(summaryCells(document)).toEqual([
      [t("trade.total.buy-side"), "₹12.34", "₹12.34"],
      [t("trade.total.sell-side"), placeholder, "₹6.78"],
      [t("trade.total.round-trip"), "₹18.01", placeholder],
    ]);
  });

  it("keeps a negative value's minus sign in its own element, like ChargesTable", () => {
    const negative = { ...atTarget, buySideTotal: -3.21 } as unknown as CostSide;
    render(<ChargeSummary atTarget={negative} atStop={atStop} currencySymbol="₹" fmt={plain} headingId="h" t={t} />);
    expect(document.querySelector(".trade-charge-summary-table .trade-sign")?.textContent).toMatch(/^[-\u2212]$/);
  });

  it("uses its own class and not the trade-charges class", () => {
    render(<ChargeSummary atTarget={atTarget} atStop={atStop} currencySymbol="₹" fmt={plain} headingId="h" t={t} />);
    const table = document.querySelector(".trade-charge-summary-table");
    expect(table).not.toBeNull();
    expect(table?.classList.contains("trade-charges")).toBe(false);
    expect(document.querySelector(".trade-charge-summary .trade-charges")).toBeNull();
    expect(document.querySelector(".trade-charge-summary .trade-charge-total")).toBeNull();
  });
});

describe("ChargeSummary link", () => {
  it("goes to the heading, moves focus there on click, and keeps the address", () => {
    render(
      <>
        <ChargeSummary atTarget={atTarget} atStop={atStop} currencySymbol="₹" fmt={plain} headingId="charges-heading" t={t} />
        <h2 id="charges-heading" tabIndex={-1}>
          Charges
        </h2>
      </>,
    );
    const link = document.querySelector<HTMLAnchorElement>("a.trade-charge-summary-link");
    expect(link?.textContent).toBe("See below for more details");
    expect(link?.getAttribute("href")).toBe("#charges-heading");
    const before = window.location.href;
    if (link !== null) fireEvent.click(link);
    expect(document.activeElement?.id).toBe("charges-heading");
    expect(window.location.href).toBe(before);
  });

  it("is at least 44px tall", () => {
    // Hand-worked: min-height 2.75rem x 16 = 44px.
    const rule = blocks.filter((b) => b.selector === ".trade-charge-summary-link").flatMap((b) => declarationsOf(b.body));
    const minHeight = rule.filter(([p]) => p === "min-height").map(([, v]) => v).pop();
    expect(minHeight).toBe("2.75rem");
    expect(2.75 * 16).toBe(44);
    expect(rule.filter(([p]) => p === "display").map(([, v]) => v).pop()).toBe("inline-flex");
  });
});

describe("Check tab with the charge summary", () => {
  it("has no Show every charge button, shows both full tables, and links to the Charges heading", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const panel = document.querySelector(".trade-checks-panel");
    expect(panel?.querySelector("button")).toBeNull();
    expect(Array.from(document.querySelectorAll("button")).some((b) => /every charge/i.test(b.textContent ?? ""))).toBe(false);
    const section = document.querySelector(".trade-charges-section");
    const tables = section?.querySelectorAll("table.trade-charges") ?? [];
    expect(tables).toHaveLength(2);
    for (const table of Array.from(tables)) expect(table.closest("[hidden]")).toBeNull();
    const link = panel?.querySelector("a.trade-charge-summary-link");
    expect(link?.getAttribute("href")).toBe("#trade-charges-title");
    expect(document.getElementById("trade-charges-title")?.tagName).toBe("H2");
  });

  it("shows in the summary the totals that the two full tables show", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const [targetTable, stopTable] = Array.from(document.querySelectorAll(".trade-charges-section table.trade-charges"));
    const totals = (table: Element | undefined): string[] =>
      Array.from(table?.querySelectorAll(".trade-charge-total td") ?? [], (c) => c.textContent ?? "");
    const rows = Array.from(document.querySelectorAll(".trade-charge-summary-table tbody tr"));
    expect(rows.map((r) => r.children[1]?.textContent)).toEqual(totals(targetTable));
    expect(rows.map((r) => r.children[2]?.textContent)).toEqual(totals(stopTable));
  });
});

describe("ChargeSummary text in both languages", () => {
  it("has English and Bengali text for each new key, and the Bengali entries are marked needs-review", () => {
    for (const key of ["trade.checks.summary-at-target", "trade.checks.summary-at-stop", "trade.checks.summary-link"]) {
      expect(t(key), key).not.toBe("");
      expect(tBn(key), key).not.toBe("");
      expect(tBn(key), key).not.toBe(t(key));
      expect((bnJson as Record<string, { review: string }>)[key]?.review, key).toBe("needs-review");
      expect(typeof (enJson as Record<string, unknown>)[key], key).toBe("string");
    }
    expect(t("trade.checks.summary-link")).toBe("See below for more details");
  });

  it("removed the key of the old button from both catalogues", () => {
    expect(Object.keys(enJson)).not.toContain("trade.details.show-charges");
    expect(Object.keys(bnJson)).not.toContain("trade.details.show-charges");
  });
});
