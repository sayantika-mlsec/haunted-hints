// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { setMarket } from "../helpers/set-market";

afterEach(() => {
  cleanup();
});

const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

function control(labelKey: string): HTMLInputElement {
  const found = Array.from(document.querySelectorAll("label"))
    .filter((l) => l.textContent === text(labelKey))
    .map((l) => document.getElementById(l.htmlFor) as HTMLInputElement);
  expect(found).toHaveLength(1);
  return found[0];
}

const edit = (labelKey: string, value: string): void => {
  fireEvent.change(control(labelKey), { target: { value } });
};

// Fixture: India stock delivery, account 500000, risk 1%, buy 1000, stop 950, target 1100, no override.
function setFixture(): void {
  render(<TradeApp applyTitle={vi.fn()} />);
  setMarket("india-stock-delivery");
  edit("trade.field.account", "500000");
  edit("trade.field.buy-price", "1000");
  edit("trade.field.stop", "950");
  edit("trade.field.target", "1100");
  edit("trade.field.shares-override", "");
  edit("trade.field.risk-percent", "1");
}

const pageText = (): string => document.body.textContent ?? "";

function sharesShown(): string {
  const row = Array.from(document.querySelectorAll(".trade-output-row")).find(
    (r) => r.querySelector("dt")?.textContent === text("trade.output.shares"),
  );
  return row?.querySelector("dd")?.textContent ?? "";
}

describe("Trade_UI sliders", () => {
  it("moving the stop slider one step gives the same outputs as typing the same stop", () => {
    setFixture();
    // 950.00 is 95000 cents, so one step up is 95001 cents, which is 950.01.
    fireEvent.change(control("trade.slider.stop"), { target: { value: "95001" } });
    expect(control("trade.field.stop").value).toBe("950.01");
    const moved = pageText();
    cleanup();

    setFixture();
    edit("trade.field.stop", "950.01");
    expect(pageText()).toBe(moved);
  });

  it("moving the target slider one step gives the same outputs as typing the same target", () => {
    setFixture();
    // 1100.00 is 110000 cents, so one step up is 110001 cents, which is 1100.01.
    fireEvent.change(control("trade.slider.target"), { target: { value: "110001" } });
    expect(control("trade.field.target").value).toBe("1100.01");
    const moved = pageText();
    cleanup();

    setFixture();
    edit("trade.field.target", "1100.01");
    expect(pageText()).toBe(moved);
  });

  it("shows the slider value as displayNumber text and keeps the box and the slider paired", () => {
    setFixture();
    const slider = control("trade.slider.stop");
    expect(slider.min).toBe("1");
    // Buy 1000.00 is on the grid, so the greatest grid price below it is 999.99 (99999 cents).
    expect(slider.max).toBe("99999");
    expect(slider.step).toBe("1");
    expect(control("trade.slider.target").min).toBe("100001");
    // Search limit: twice the buy price, 2000.00 (200000 cents).
    expect(control("trade.slider.target").max).toBe("200000");
    expect(slider.value).toBe("95000");
    expect(slider.parentElement?.querySelector("output")?.textContent).toBe("950.00");
  });

  it("keeps a typed shares override and recomputes the formula shares", () => {
    setFixture();
    // Formula: risk amount 500000 x 1% = 5000; loss per share 1000 - 950 = 50; 5000 / 50 = 100 shares.
    expect(sharesShown()).toContain("100");
    // Stop 960: loss per share 40; 5000 / 40 = 125 shares (125 x 1000 = 125000, within the account).
    fireEvent.change(control("trade.slider.stop"), { target: { value: "96000" } });
    expect(sharesShown()).toContain("125");

    edit("trade.field.shares-override", "7");
    expect(sharesShown()).toContain("7");
    // Back to stop 950: the override stays 7 and the shares stay 7.
    fireEvent.change(control("trade.slider.stop"), { target: { value: "95000" } });
    expect(control("trade.field.shares-override").value).toBe("7");
    expect(sharesShown()).toContain("7");
    // Without the override the formula gives 100 again.
    edit("trade.field.shares-override", "");
    expect(sharesShown()).toContain("100");
  });

  it("counts a slider move as an input change", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    expect(pageText()).toContain(text("trade.example.label"));
    fireEvent.change(control("trade.slider.stop"), { target: { value: "9500" } });
    expect(pageText()).not.toContain(text("trade.example.label"));
  });

  it("disables both sliders and gives the reason without a valid buy price", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    expect(control("trade.slider.stop").disabled).toBe(false);
    expect(control("trade.slider.target").disabled).toBe(false);
    edit("trade.field.buy-price", "");
    expect(control("trade.slider.stop").disabled).toBe(true);
    expect(control("trade.slider.target").disabled).toBe(true);
    expect(document.querySelectorAll(".trade-slider-reason")).toHaveLength(2);
    expect(pageText()).toContain(text("trade.slider.disabled-reason"));
    expect(control("trade.slider.stop").getAttribute("aria-describedby")).not.toBeNull();
  });

  it("disables a slider whose range is empty", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    // Buy 0.005 has no grid price below it, so the stop range is empty.
    edit("trade.field.buy-price", "0.005");
    expect(control("trade.slider.stop").disabled).toBe(true);
  });

  it("disables both sliders while a Learning_Problem has started", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const start = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === text("trade.learn.start"));
    expect(start).toBeDefined();
    fireEvent.click(start as HTMLButtonElement);
    expect(control("trade.slider.stop").disabled).toBe(true);
    expect(control("trade.slider.target").disabled).toBe(true);
  });
});

describe("slider styling", () => {
  // Vitest runs from the repo root; import.meta.url is not a file URL under jsdom.
  const dir = "apps/trade-checker/ui/";

  it("sets no inline style on the sliders", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    for (const key of ["trade.slider.stop", "trade.slider.target"]) {
      const slider = control(key);
      expect(slider.hasAttribute("style")).toBe(false);
      expect(slider.parentElement?.hasAttribute("style")).toBe(false);
    }
  });

  it("styles the sliders in the stylesheet with --hh-* properties and not in the source", () => {
    const css = readFileSync(dir + "trade-checker.css", "utf8");
    expect(css).toMatch(/\.trade-slider\b/);
    const source = readFileSync(dir + "sliders.tsx", "utf8");
    expect(source).not.toMatch(/\bstyle\s*=/);
    expect(source).not.toMatch(/\.style\b/);
  });
});
