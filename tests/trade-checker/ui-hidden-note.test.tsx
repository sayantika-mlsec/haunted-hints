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

function mustButton(label: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).filter((b) => b.textContent === label);
  expect(found).toHaveLength(1);
  return found[0];
}

function openTab(key: string): void {
  fireEvent.click(mustButton(text(key)));
}

function typeWinRate(value: string): void {
  openTab("trade.tabs.simulate");
  const label = Array.from(document.querySelectorAll("label")).find((l) => l.textContent === text("trade.sim.field.win-rate"));
  if (label === undefined) throw new Error("no win-rate box");
  fireEvent.change(document.getElementById(label.htmlFor) as HTMLInputElement, { target: { value } });
}

/** The notes that are on the page and not inside a panel of a tab that is off. */
function visibleNotes(): Element[] {
  return Array.from(document.querySelectorAll(".trade-hidden-note")).filter(
    (note) => note.closest(".trade-tab-off") === null,
  );
}

const NOTE = "trade.learn.hidden-note";

describe("Hidden_Note", () => {
  it("is one sentence in each language, the old long label", () => {
    expect(text(NOTE)).toBe("Hidden until you answer this step.");
    expect(text(NOTE, "bn")).toBe("এই ধাপের উত্তর না দেওয়া পর্যন্ত লুকানো।");
  });

  it("shows nowhere outside Learn mode", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    typeWinRate("50");
    for (const tab of ["trade.tabs.check", "trade.tabs.simulate", "trade.tabs.learn"]) {
      openTab(tab);
      expect(document.querySelectorAll(".trade-hidden-note")).toHaveLength(0);
      expect(document.body.textContent).not.toContain(text(NOTE));
    }
  });

  it("shows once on Check, once on Simulate and not on Learn while a step is unanswered", () => {
    // Starting example: every step answer is unanswered at the start of practise, so the shares figure
    // (an Outputs row and a tile) and both money sizes show the one label.
    // Check tab: 1 note above the tiles. Simulate tab (win rate typed, so the tiles exist): 1 note above its tiles.
    // Learn tab: 0 notes. Total shown across the three tabs: 1 + 1 + 0 = 2, and never 2 on one tab.
    render(<TradeApp applyTitle={vi.fn()} />);
    typeWinRate("50");
    fireEvent.click(mustButton(text("trade.learn.start")));
    fireEvent.click(mustButton(text("ui.phase.next")));
    fireEvent.click(mustButton(text("ui.phase.next")));
    fireEvent.click(mustButton(text("ui.phase.start-practise")));

    openTab("trade.tabs.check");
    expect(visibleNotes()).toHaveLength(1);
    expect(document.querySelectorAll(".trade-hidden-note")).toHaveLength(1);

    openTab("trade.tabs.simulate");
    expect(visibleNotes()).toHaveLength(1);
    expect(document.querySelectorAll(".trade-hidden-note")).toHaveLength(1);

    openTab("trade.tabs.learn");
    expect(document.querySelectorAll(".trade-hidden-note")).toHaveLength(0);
  });
});
