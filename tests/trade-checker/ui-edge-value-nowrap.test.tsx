// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { EdgePanel } from "../../apps/trade-checker/ui/edge-panel";
import { createFormatter } from "../../apps/trade-checker/ui/display";

afterEach(() => {
  cleanup();
});

const css = readFileSync("apps/trade-checker/ui/trade-checker.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("Edge value stays on one line", () => {
  // Hand-worked example, India profile (symbol "₹"), average result -18.01:
  // formatted text = "-18.01" -> sign "-", number "18.01"; symbol "₹".
  // The three parts must read "-₹18.01" and sit in one .trade-value element,
  // which has white-space: nowrap, so a wrap point can fall only before the
  // whole value (after "Average per trade") and never between "-" and "₹18.01".
  it("holds the sign, symbol and number of -18.01 in one trade-value element with the no-break rule", () => {
    const { container } = render(
      <EdgePanel
        winRateText="40"
        winRateError={null}
        edge={{ status: "ok", winRate: 0.4, edgeValue: -18.01 }}
        currencySymbol={"\u20B9"}
        dispatch={vi.fn()}
        showWinRate={false}
        fmt={createFormatter(new Set<string>(), "hidden")}
        t={(key) => key}
      />,
    );
    const values = container.querySelectorAll("p.trade-edge-value .trade-value");
    expect(values).toHaveLength(1);
    const value = values[0];
    expect(value.querySelector(".trade-sign")?.textContent).toBe("-");
    expect(value.querySelector(".trade-currency")?.textContent).toBe("\u20B9");
    expect(value.querySelector(".trade-number")?.textContent).toBe("18.01");
    // The wrapper holds no text of its own and adds no character.
    expect(value.textContent).toBe("-\u20B918.01");
    expect(Array.from(value.childNodes).every((node) => node.nodeType === 1)).toBe(true);
    // The three parts are direct children of the one wrapper.
    expect(Array.from(value.children).map((child) => child.className)).toEqual(["trade-sign", "trade-currency", "trade-number"]);
    // The wrapper carries the no-break rule.
    const rule = /(?:^|[,}\s])\.trade-value\s*(?:,[^{}]*)?\{[^{}]*white-space:\s*nowrap/.test(css);
    expect(rule).toBe(true);
  });
});
