// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { translate } from "skeleton";
import { readFileSync } from "node:fs";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { InstrumentChips, MarketToggle } from "../../apps/trade-checker/ui/market-toggle";
import { initialForm } from "../../apps/trade-checker/ui/form-state";
import { STARTING_EXAMPLE } from "../../apps/trade-checker/src/defaults";
import type { Profile } from "../../apps/trade-checker/fees/types";

afterEach(() => {
  cleanup();
});

const t = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

function setup(profile: Profile) {
  const onSelect = vi.fn();
  render(
    <>
      <MarketToggle profile={profile} onSelect={onSelect} t={t} />
      <InstrumentChips profile={profile} onSelect={onSelect} t={t} />
    </>,
  );
  return onSelect;
}

/*
 * Hand-worked mapping (three controls, three engine ids):
 *   US $     -> "us-stock-etf"
 *   Stock    -> "india-stock-delivery"
 *   ETF      -> "india-etf-delivery"
 *   India ₹  -> keeps the current India id; from "us-stock-etf" it gives "india-stock-delivery".
 */
describe("market toggle mapping", () => {
  it("US $ selects us-stock-etf", () => {
    const onSelect = setup("india-stock-delivery");
    fireEvent.click(screen.getByRole("button", { name: "US $" }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("us-stock-etf");
  });

  it("the Stock chip selects india-stock-delivery", () => {
    const onSelect = setup("india-etf-delivery");
    fireEvent.click(screen.getByRole("button", { name: "Stock" }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("india-stock-delivery");
  });

  it("the ETF chip selects india-etf-delivery", () => {
    const onSelect = setup("india-stock-delivery");
    fireEvent.click(screen.getByRole("button", { name: "ETF" }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("india-etf-delivery");
  });

  it("India ₹ from US selects india-stock-delivery and keeps the India instrument otherwise", () => {
    const fromUs = setup("us-stock-etf");
    fireEvent.click(screen.getByRole("button", { name: "India ₹" }));
    expect(fromUs).toHaveBeenCalledExactlyOnceWith("india-stock-delivery");
    cleanup();
    const fromEtf = setup("india-etf-delivery");
    fireEvent.click(screen.getByRole("button", { name: /India ₹/ }));
    expect(fromEtf).toHaveBeenCalledExactlyOnceWith("india-etf-delivery");
  });
});

describe("market toggle display", () => {
  it("shows India ₹ before US $", () => {
    setup("us-stock-etf");
    const names = screen.getAllByRole("button").map((b) => b.textContent);
    expect(names).toEqual(["India ₹", "✓ US $"]);
  });

  it("shows the Stock and ETF chips only under India, and no chip for Delivery (CNC) or Zerodha", () => {
    setup("us-stock-etf");
    expect(screen.queryByRole("button", { name: /Stock|ETF/ })).toBeNull();
    cleanup();
    setup("india-stock-delivery");
    const names = screen.getAllByRole("button").map((b) => b.textContent);
    expect(names).toEqual(["✓ India ₹", "US $", "✓ Stock", "ETF"]);
    expect(screen.queryByRole("button", { name: /Delivery|CNC|Zerodha/ })).toBeNull();
  });

  it("reflects the app's default market on load", () => {
    const initial = initialForm().profile;
    expect(initial).toBe(STARTING_EXAMPLE.profile);
    setup(initial as Profile);
    expect(screen.getByRole("button", { name: /Stock/ }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: /ETF/ }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("button", { name: /India/ }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: /US/ }).getAttribute("aria-pressed")).toBe("false");
  });

  it("uses aria-pressed only, marks the selection by check mark and weight 600, and sizes controls at 44px", () => {
    setup("india-etf-delivery");
    for (const b of screen.getAllByRole("button")) {
      expect(b.tagName).toBe("BUTTON");
      expect(b.hasAttribute("aria-selected")).toBe(false);
      expect(b.hasAttribute("aria-pressed")).toBe(true);
    }
    const etf = screen.getByRole("button", { name: /ETF/ });
    expect(etf.textContent).toBe("✓ ETF");
    expect(etf.className).toContain("trade-market-active");
    const css = readFileSync("apps/trade-checker/ui/trade-checker.css", "utf8");
    expect(/\.trade-market-active\s*\{([^}]*)\}/.exec(css)?.[1]).toMatch(/font-weight\s*:\s*600/);
    const sized = /\.trade-market-button\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(sized).toMatch(/min-height\s*:\s*44px/);
    expect(sized).toMatch(/min-width\s*:\s*44px/);
  });
});
