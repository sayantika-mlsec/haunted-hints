// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

afterEach(() => {
  cleanup();
});

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);

function openTab(key: string): void {
  const tab = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === text(key));
  if (tab === undefined) throw new Error("no tab " + key);
  fireEvent.click(tab);
}

function footer(): Element {
  const found = document.querySelector("footer.trade-sim-footer");
  if (found === null) throw new Error("no simulate footer");
  return found;
}

const shown = (element: Element): boolean => element.closest(".trade-tab-off") === null;

/** Paragraph elements on the page that are visible and hold exactly this text. */
function visibleCopies(value: string): Element[] {
  return Array.from(document.querySelectorAll("p")).filter((p) => p.textContent === value && shown(p));
}

describe("Simulate tab footer", () => {
  it("shows the assumption and the not-advice line on the Simulate tab, before a valid win rate", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    openTab("trade.tabs.simulate");
    // No win rate has been typed, so the simulator shows its prompt.
    expect(document.body.textContent).toContain(text("trade.sim.prompt"));
    expect(shown(footer())).toBe(true);
    expect(footer().textContent).toContain(text("trade.sim.footer.assumption"));
    expect(footer().textContent).toContain(text("trade.footer.not-advice"));
  });

  it("is hidden on the Check and Learn tabs", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    expect(shown(footer())).toBe(false);
    openTab("trade.tabs.learn");
    expect(shown(footer())).toBe(false);
    openTab("trade.tabs.simulate");
    expect(shown(footer())).toBe(true);
  });

  it("shows the not-advice text once on the Simulate tab, in both languages", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    openTab("trade.tabs.simulate");
    expect(visibleCopies(text("trade.footer.not-advice"))).toHaveLength(1);
    const bn = document.querySelector<HTMLElement>('.hh-language button[lang="bn"]');
    if (bn === null) throw new Error("no language button");
    fireEvent.click(bn);
    expect(visibleCopies(text("trade.footer.not-advice", "bn"))).toHaveLength(1);
  });

  it("states no forecast and gives no advice, in English and Bengali", () => {
    const words = /\b(will|should|must|recommend|advise|buy|sell|guarantee|predict|forecast)\b/i;
    expect(text("trade.sim.footer.assumption")).not.toMatch(words);
    // The footer says "can", never "will". Bengali has no digits.
    expect(text("trade.sim.footer.assumption", "bn")).not.toMatch(/[০-৯0-9]/);
    expect(text("trade.sim.footer.assumption", "bn").length).toBeGreaterThan(0);
  });
});
