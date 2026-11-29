// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { readFileSync } from "node:fs";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { InstrumentRow, MarketToggle } from "../../apps/trade-checker/ui/market-toggle";
import type { Profile } from "../../apps/trade-checker/fees/types";

afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");
const css = readFileSync("apps/trade-checker/ui/trade-checker.css", "utf8");
const block = (selector: string): string => {
  const escaped = selector.replace(/[.]/g, "\\.");
  return new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";
};

function row(profile: Profile): HTMLElement | null {
  const { container } = render(<InstrumentRow profile={profile} onSelect={vi.fn()} t={t} />);
  return container.querySelector(".trade-chip-row");
}

describe("Stage chip row (Requirement 135.2 to 135.4)", () => {
  it("India shows Stock, ETF, Delivery (CNC), Zerodha in that order; the last two are plain spans", () => {
    const el = row("india-stock-delivery");
    const kids = Array.from(el?.querySelectorAll("button, span.trade-pill") ?? []);
    expect(kids.map((k) => (k.textContent ?? "").replace("\u2713 ", ""))).toEqual(["Stock", "ETF", "Delivery (CNC)", "Zerodha"]);
    expect(kids.map((k) => k.tagName)).toEqual(["BUTTON", "BUTTON", "SPAN", "SPAN"]);
    expect(kids[0]?.textContent).toBe("\u2713 Stock");
    expect(kids[0]?.getAttribute("aria-pressed")).toBe("true");
  });

  it("US shows none of the four", () => {
    expect(row("us-stock-etf")).toBeNull();
    expect(document.body.textContent).toBe("");
  });

  it("the header toggle shows only India and US", () => {
    const { container } = render(<MarketToggle profile="india-stock-delivery" onSelect={vi.fn()} t={t} />);
    expect(container.textContent).toBe("\u2713 India \u20b9US $");
  });
});

describe("chip row pill CSS", () => {
  it("row wraps with a 0.5rem gap; pills use 0.5rem 0.75rem, 999px, chip token, 0.8125rem", () => {
    // Mockup: gap 8px = 0.5rem; padding 8px 12px = 0.5rem 0.75rem; 13px = 0.8125rem.
    const r = block(".trade-chip-row");
    expect(r).toMatch(/flex-wrap\s*:\s*wrap/);
    expect(r).toMatch(/gap\s*:\s*0\.5rem/);
    const p = block(".trade-pill");
    expect(p).toMatch(/padding\s*:\s*0\.5rem 0\.75rem/);
    expect(p).toMatch(/border-radius\s*:\s*999px/);
    expect(p).toMatch(/background\s*:\s*var\(--hh-color-chip\)/);
    expect(p).toMatch(/font-size\s*:\s*0\.8125rem/);
    expect(/(^|[\s;{])order\s*:/.test(r + p)).toBe(false);
  });
});
