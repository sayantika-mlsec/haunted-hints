// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

afterEach(cleanup);

const text = (key: string): string => translate(STATIC_CATALOGUES, key, "en");

function headings(): HTMLHeadingElement[] {
  return Array.from(document.querySelectorAll<HTMLHeadingElement>("h1, h2, h3, h4, h5, h6"));
}

const level = (h: HTMLHeadingElement): number => Number(h.tagName.slice(1));

// Requirement 61.1-61.4.
describe("Check tab heading order", () => {
  it("skips no level, going down the page", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const levels = headings().map(level);
    expect(levels.length).toBeGreaterThan(5);
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i += 1) {
      expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
    }
  });

  it("gives the tiles, price ladder and checks one h2 each, with the four tile titles as h3", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    const h2Texts = headings().filter((h) => level(h) === 2).map((h) => h.textContent);
    for (const key of ["trade.tiles.title", "trade.ladder.title", "trade.checks.title"]) {
      expect(h2Texts.filter((x) => x === text(key))).toHaveLength(1);
    }
    const titles = Array.from(document.querySelectorAll(".trade-tile-title"));
    expect(titles).toHaveLength(4);
    for (const title of titles) expect(title.tagName).toBe("H3");
    const all = headings().map((h) => h.textContent);
    expect(new Set(all).size).toBe(all.length);
  });
});
