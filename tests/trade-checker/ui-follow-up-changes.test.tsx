// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 11.17: change 4 (the exits sentence), change 5 (the hidden "Trade figures" heading) and change 6 (the footer line).
afterEach(() => {
  cleanup();
});

const text = (key: string, language: "en" | "bn" = "en"): string => translate(STATIC_CATALOGUES, key, language);
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);

function decls(selector: string): Map<string, string> {
  const found = blocks.filter((b) => b.selector === selector);
  expect(found.length, selector).toBeGreaterThan(0);
  const out = new Map<string, string>();
  for (const block of found) for (const [p, v] of declarationsOf(block.body)) out.set(p, v);
  return out;
}

function clickButton(label: string): void {
  const button = Array.from(document.querySelectorAll("button")).find((b) => (b.textContent ?? "").includes(label));
  if (button === undefined) throw new Error("no button " + label);
  fireEvent.click(button);
}

describe("The which-exit sentence (change 4)", () => {
  it("is 0.8125rem and muted", () => {
    // Hand-worked: 0.8125rem x 16 = 13px.
    const d = decls(".trade-warning-exits");
    expect(d.get("font-size")).toBe("0.8125rem");
    expect(0.8125 * 16).toBe(13);
    expect(d.get("color")).toBe("var(--hh-color-muted-text)");
  });

  it("is the one p.trade-warning-exits on the Check tab, with the catalogue text", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const sentences = document.querySelectorAll("p.trade-warning-exits");
    expect(sentences).toHaveLength(1);
    expect(sentences[0]?.textContent).toBe(text("trade.warning.which-exit"));
  });
});

describe("The Trade figures heading (change 5)", () => {
  it("stays in the document as an h2 with the existing text, in both languages", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const heading = (): Element | undefined =>
      Array.from(document.querySelectorAll("h2")).find((h) => h.classList.contains("trade-tiles-title"));
    expect(heading()?.textContent).toBe(text("trade.tiles.title"));
    fireEvent.click(document.querySelector('.hh-language button[lang="bn"]') as Element);
    expect(heading()?.textContent).toBe(text("trade.tiles.title", "bn"));
  });

  it("is hidden by the clip rule only: no display none, no visibility hidden, no aria-hidden, no hidden attribute", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const heading = document.querySelector("h2.trade-tiles-title");
    expect(heading?.classList.contains("trade-visually-hidden")).toBe(true);
    expect(heading?.hasAttribute("aria-hidden")).toBe(false);
    expect(heading?.hasAttribute("hidden")).toBe(false);
    expect(heading?.closest("[aria-hidden], [hidden]")).toBeNull();
    const clip = decls(".trade-visually-hidden");
    expect(clip.get("position")).toBe("absolute");
    expect(clip.get("width")).toBe("1px");
    expect(clip.get("height")).toBe("1px");
    expect(clip.get("clip")).toBe("rect(0 0 0 0)");
    expect(clip.get("clip-path")).toBe("inset(50%)");
    expect(clip.has("display")).toBe(false);
    expect(clip.has("visibility")).toBe(false);
    // The heading has no rule of its own that could hide it.
    expect(blocks.filter((b) => b.selector.includes("trade-tiles-title"))).toEqual([]);
  });

  it("keeps the heading order valid: no level is skipped going down the page", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const levels = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6"), (h) => Number(h.tagName.slice(1)));
    expect(levels.length).toBeGreaterThan(5);
    for (let i = 1; i < levels.length; i++) expect(levels[i]! - levels[i - 1]!, String(i)).toBeLessThanOrEqual(1);
  });
});

describe("The first footer line (change 6)", () => {
  const line = (): Element => {
    const found = document.querySelector("footer.trade-footer .trade-footer-line");
    if (found === null) throw new Error("no footer line");
    return found;
  };

  it("groups sources, date checked, product and broker at the left, and puts Not investment advice last", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    clickButton(text("trade.market-toggle.india"));
    const children = Array.from(line().children);
    expect(children).toHaveLength(2);
    expect(children[0]?.classList.contains("trade-footer-facts")).toBe(true);
    expect(children[1]?.tagName).toBe("P");
    expect(children[1]?.textContent).toBe(text("trade.footer.not-advice"));
    const facts = Array.from(children[0]?.children ?? [], (c) => c.textContent ?? "");
    expect(facts[0]).toContain("Charge sources");
    expect(facts.some((f) => f.includes("Rates checked"))).toBe(true);
    expect(facts[facts.length - 1]).toBe(text("trade.footer.india-product"));
    expect(facts).not.toContain(text("trade.footer.not-advice"));
  });

  it("keeps the same order in Bengali", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    clickButton(text("trade.market-toggle.india"));
    fireEvent.click(document.querySelector('.hh-language button[lang="bn"]') as Element);
    const children = Array.from(line().children);
    expect(children[0]?.classList.contains("trade-footer-facts")).toBe(true);
    expect(children[1]?.textContent).toBe(text("trade.footer.not-advice", "bn"));
    const facts = Array.from(children[0]?.children ?? [], (c) => c.textContent ?? "");
    expect(facts[facts.length - 1]).toBe(text("trade.footer.india-product", "bn"));
  });

  it("holds only the not-advice sentence outside the group for the US profile", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    clickButton(text("trade.market-toggle.us"));
    const facts = Array.from(line().querySelector(".trade-footer-facts")?.children ?? [], (c) => c.textContent ?? "");
    expect(facts.some((f) => f.includes("Delivery (CNC)"))).toBe(false);
    expect(line().lastElementChild?.textContent).toBe(text("trade.footer.not-advice"));
  });

  it("is a wrapping flex row with the group at the left and the sentence at the right", () => {
    const row = decls(".trade-footer-line");
    expect(row.get("display")).toBe("flex");
    expect(row.get("flex-wrap")).toBe("wrap");
    expect(row.get("justify-content")).toBe("space-between");
    const group = decls(".trade-footer-facts");
    expect(group.get("display")).toBe("flex");
    expect(group.get("flex-wrap")).toBe("wrap");
    expect(group.get("min-width")).toBe("0");
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(stripped).not.toMatch(/(^|[\s;{])order\s*:/);
    expect(stripped).not.toMatch(/-reverse/);
    expect(stripped).not.toMatch(/margin-inline-start:\s*auto/);
  });
});
