import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 115.7: the Simulate verdict card and the small stones, read from the CSS text and the markup source,
// because jsdom has no layout.
// Hand-worked (Requirement 193, twice the old size): 3.75rem x 16 = 60px wide, 4.75rem x 16 = 76px high, gap 0.375rem x 16 = 6 units.
// Headline 1.625rem x 16 = 26px. Card radius 1.25rem x 16 = 20px, padding 1.5rem x 16 = 24px, gap 0.875rem x 16 = 14px.
const blocks = cssBlocks(readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url));
const tsx = readTextFile("../../apps/trade-checker/ui/simulator-panel.tsx", import.meta.url);

function decls(selector: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const block of blocks) {
    if (block.media !== null || block.selector.replace(/\s+/g, " ") !== selector) continue;
    for (const [property, value] of declarationsOf(block.body)) map.set(property, value);
  }
  return map;
}

describe("Simulate verdict card CSS (Requirement 115)", () => {
  it("sets the card radius, padding, border, gap and flat background (115.1, 115.2)", () => {
    const card = decls(".trade-sim-verdict-box");
    expect(card.get("border-radius")).toBe("1.25rem");
    expect(card.get("padding")).toBe("1.5rem");
    expect(card.get("border")).toBe("1px solid #5a2640");
    expect(card.get("gap")).toBe("0.875rem");
    expect(card.get("background")).toBe("#2a1420");
    expect(card.get("background")).not.toMatch(/gradient/i);
  });

  it("sets the headline in the heading face at 1.625rem, 600, line height 1.25 (115.3)", () => {
    const headline = decls(".trade-sim-verdict");
    expect(headline.get("font-family")).toBe("var(--hh-font-family-heading)");
    expect(headline.get("font-size")).toBe("1.625rem");
    expect(headline.get("font-weight")).toBe("600");
    expect(headline.get("line-height")).toBe("1.25");
  });

  it("sets the stone size, the data image colours, the gap, the base alignment and wrapping (115.4)", () => {
    const stone = decls(".trade-sim-stones .trade-tombstone");
    expect(stone.get("width")).toBe("3.75rem");
    expect(stone.get("height")).toBe("4.75rem");
    // Requirement 140.5, 140.12: the stone art is the Simulate sprite on ::before.
    expect(stone.get("background")).toBe("none");
    expect(decls(".trade-sim-stones .trade-tombstone::before").get("background")).toContain("var(--trade-stone-sprite-sim)");
    const row = decls(".trade-sim-stones");
    expect(row.get("gap")).toBe("0.375rem");
    expect(row.get("align-items")).toBe("flex-end");
    expect(row.get("flex-wrap")).toBe("wrap");
  });
});

describe("Simulate verdict card markup (Requirement 115.5, 115.6)", () => {
  it("caps the stones at 20, shows the more text above 20, draws none while hidden, and hides the row", () => {
    expect(tsx).toMatch(/MAX_STONES\s*=\s*20\b/);
    expect(tsx).toContain("summary.median > MAX_STONES ? MAX_STONES : summary.median");
    expect(tsx).toContain("streakHidden ? 0");
    expect(tsx).toContain('<ul className="trade-sim-stones" aria-hidden="true">');
    expect(tsx).toContain("more > 0 ?");
  });

  it("adds no eyebrow and no half-the-runs line to the card", () => {
    const card = tsx.slice(tsx.indexOf('<div className="trade-sim-verdict-box">'), tsx.indexOf("<StreakTiles"));
    expect(card).not.toMatch(/eyebrow|half/i);
    expect(card.match(/<p\b/g)?.length).toBe(3);
    expect(card).toContain('<p className="trade-hidden-note">');
    expect(card).toContain("<OneInTwentyLine");
  });
});
