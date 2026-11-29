// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 11.13 (Requirement 142): the first footer line, then the four sections, then the statements.
afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);

function precedes(a: Element, b: Element): boolean {
  return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

function pick(selector: string): Element {
  const found = document.querySelector(selector);
  if (found === null) throw new Error("missing " + selector);
  return found;
}

describe("Footer line and moved content (Requirement 142)", () => {
  it("holds sources and date, then Not investment advice, in the first footer line", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const line = pick("footer.trade-footer .trade-footer-line");
    // Changed in task 11.17: the sources, the date and the product sit in one group (div.trade-footer-facts), so the
    // items are read from that group. The last child of the line is still "Not investment advice".
    const facts = line.querySelector(".trade-footer-facts");
    const texts = Array.from(facts?.children ?? []).map((p) => p.textContent ?? "");
    const sources = texts.findIndex((x) => x.includes("Zerodha") || x.toLowerCase().includes("source") || x.includes("charges"));
    const checked = texts.findIndex((x) => x.includes("checked"));
    expect(sources).toBe(0);
    expect(checked).toBeGreaterThan(0);
    expect(line.lastElementChild?.textContent).toBe(t("trade.footer.not-advice"));
  });

  it("puts the four sections, then the statements, after the first footer line, in DOM order", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const order = [
      pick(".trade-footer-line"),
      pick(".trade-outputs"),
      pick(".trade-charges-section"),
      pick(".trade-break-even-section"),
      pick(".trade-edge-section"),
      pick(".trade-notes"),
    ];
    for (let i = 0; i + 1 < order.length; i += 1) expect(precedes(order[i], order[i + 1])).toBe(true);
    const sections = pick(".trade-footer-sections");
    expect(Array.from(sections.children).map((c) => c.className.replace(" trade-tab-off", ""))).toEqual([
      "trade-outputs",
      "trade-charges-section",
      "trade-break-even-section",
      "trade-edge-section",
    ]);
    expect(pick(".hh-shell__footer").contains(sections)).toBe(true);
  });

  it("keeps the headings and aria-labelledby of the four sections", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    for (const [cls, id] of [
      [".trade-outputs", "trade-outputs-title"],
      [".trade-charges-section", "trade-charges-title"],
      [".trade-break-even-section", "trade-break-even-title"],
      [".trade-edge-section", "trade-edge-title"],
    ]) {
      expect(pick(cls).getAttribute("aria-labelledby")).toBe(id);
      expect(pick("#" + id).tagName).toBe("H2");
    }
  });

  it("renders no empty Below_Region on the Check tab", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    expect(document.querySelector(".hh-shell__below")).toBeNull();
  });

  it("keeps every moved statement in the document with no button press", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const notes = pick(".trade-notes");
    for (const key of ["trade.note.one-r", "trade.note.two-exits", "trade.rounding.down", "trade.rounding.up", "trade.rounding.display-only"]) {
      expect(notes.textContent).toContain(t(key));
    }
    expect(pick(".trade-footer-statements").contains(notes)).toBe(true);
    expect(pick(".trade-footer-sections").textContent).toContain(t("trade.app.section.charges"));
  });

  it("hides the sections and statements on the other tabs and keeps the Simulate footer", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const learn = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === t("trade.tabs.learn"));
    if (learn !== undefined) fireEvent.click(learn);
    expect(pick(".trade-footer-sections").classList.contains("trade-tab-off")).toBe(true);
    expect(pick(".trade-footer-statements").classList.contains("trade-tab-off")).toBe(true);
    expect(document.querySelector("footer.trade-sim-footer")).not.toBeNull();
  });

  // Changed in task 11.17: the Show every charge button is replaced by the charge summary at the bottom of the Checks
  // panel. The two full tables in the Charges section are always visible (new tests: ui-charge-summary.test.tsx).
  it("puts the charge summary at the bottom of the Checks panel and shows the two full tables in the Charges section", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const panel = pick(".trade-checks-panel");
    expect(panel.querySelector("button")).toBeNull();
    expect(panel.lastElementChild?.classList.contains("trade-charge-summary")).toBe(true);
    expect(pick(".trade-charges-section").querySelectorAll("table.trade-charges")).toHaveLength(2);
  });

  // CSS text: jsdom has no layout.
  it("sets the first footer line CSS with no margin-inline-start: auto", () => {
    const line = blocks.find((b) => b.selector === ".trade-footer-line");
    const d = new Map(declarationsOf(line?.body ?? ""));
    expect(d.get("display")).toBe("flex");
    expect(d.get("justify-content")).toBe("space-between");
    expect(d.get("flex-wrap")).toBe("wrap");
    expect(d.get("gap")).toBe("0.5rem");
    expect(d.get("font-size")).toBe("0.75rem");
    expect(d.get("color")).toBe("var(--hh-color-faint)");
    expect(d.has("margin-inline-start")).toBe(false);
    expect(css).not.toMatch(/margin-inline-start:\s*auto/);
  });

  it("gives the sections the auto-fit grid of the old Below_Region", () => {
    const grid = blocks.find((b) => b.selector === ".trade-footer-sections");
    const d = new Map(declarationsOf(grid?.body ?? ""));
    expect(d.get("display")).toBe("grid");
    expect(d.get("grid-template-columns")).toBe("repeat(auto-fit, minmax(min(100%, 16rem), 1fr))");
    expect(css).not.toContain(".hh-shell__below");
  });
});
