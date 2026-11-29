// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { checkedOn, sourcesFor } from "../../apps/trade-checker/ui/trade-footer";

afterEach(() => {
  cleanup();
});

const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

describe("Trade_UI charges button and footer", () => {
  // Changed in task 11.17: the "Show every charge" button and its closed block are gone. Both full charge tables are
  // always in the Charges section, with no button and no hidden block around them.
  it("shows both full charge tables at all times, with no button to open them", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const tables = document.querySelectorAll(".trade-charges-section table.trade-charges");
    expect(tables).toHaveLength(2);
    for (const table of Array.from(tables)) expect(table.closest("[hidden]")).toBeNull();
    expect(document.body.textContent).not.toContain("Show every charge");
  });

  it("shows the sources and the date from the rate data, and the not-advice line", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const us = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === text("trade.market-toggle.us"));
    if (us !== undefined) fireEvent.click(us);
    const footer = document.querySelector("footer.trade-footer");
    // US profile: sources are the distinct source names of its rates, in file order.
    const sources = sourcesFor("us-stock-etf");
    expect(sources.length).toBeGreaterThan(0);
    expect(footer?.textContent).toContain(sources.join(", "));
    const date = checkedOn("us-stock-etf");
    expect(date).not.toBeNull();
    expect(footer?.textContent).toContain(date ?? "");
    expect(footer?.textContent).toContain("Not investment advice");
    expect(footer?.textContent).not.toContain("Delivery (CNC)");
  });

  it("names Delivery (CNC) and Zerodha as plain text, not chips, for India", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const india = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === text("trade.market-toggle.india"));
    if (india !== undefined) fireEvent.click(india);
    const footer = document.querySelector("footer.trade-footer");
    expect(footer?.textContent).toContain("Delivery (CNC)");
    expect(footer?.textContent).toContain("Zerodha");
    expect(footer?.querySelector("button, [role=button]")).toBeNull();
    const india1 = RATE_ENTRIES.filter((e) => e.market === "india-stock-delivery");
    expect(checkedOn("india-stock-delivery")).toBe(india1.map((e) => e.verifiedOn).sort().at(-1));
  });

  it("keeps the scope, 1R and assumptions statements on screen", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const body = document.body.textContent ?? "";
    expect(body).toContain(text("trade.scope-note"));
    expect(body).toContain(text("trade.note.one-r"));
    expect(document.querySelector(".trade-assumptions")).not.toBeNull();
  });
});
