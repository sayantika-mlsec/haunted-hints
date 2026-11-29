import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 11.6, Requirement 136: the Verdict_Card values, read from the CSS text (jsdom has no layout).
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const theme = readTextFile("../../skeleton/theme.css", import.meta.url);
const blocks = cssBlocks(css);

function decls(selector: string, media: string | null = null): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.selector === selector && x.media === media)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  expect(out.size, selector).toBeGreaterThan(0);
  return out;
}

const CARD = ".trade-verdict-card";

describe("Verdict_Card values (Requirement 136.2 to 136.6, 136.9)", () => {
  it("sets the radius, border, padding, gap, gradient and centred items", () => {
    const d = decls(CARD);
    expect(d.get("border-radius")).toBe("1.25rem");
    expect(d.get("border")).toBe("var(--hh-border-thin) solid #6b3a14");
    expect(theme).toMatch(/--hh-border-thin:\s*1px/);
    expect(d.get("padding")).toBe("1.5rem");
    expect(d.get("gap")).toBe("1.25rem");
    expect(d.get("background")).toBe("linear-gradient(135deg, #2b1a10, #1c1530)");
    expect(d.get("align-items")).toBe("center");
  });

  it("is one column below 40rem and auto plus minmax(0, 1fr) from 40rem, so nothing overflows at 400px", () => {
    // At 400px the card is one stacked column: the grid has no column template below 40rem (a block-level grid
    // item with one implicit column), and the text column has min-width 0 so long words wrap.
    expect(decls(CARD).has("grid-template-columns")).toBe(false);
    expect(decls(CARD, "(min-width: 40rem)").get("grid-template-columns")).toBe("auto minmax(0, 1fr)");
    expect(decls(".trade-verdict-text").get("min-width")).toBe("0");
  });

  it("styles the eyebrow, headline and body", () => {
    const eyebrow = decls(".trade-verdict");
    expect(eyebrow.get("font-size")).toBe("0.8125rem");
    expect(eyebrow.get("text-transform")).toBe("uppercase");
    expect(eyebrow.get("letter-spacing")).toBe("0.4px");
    // The warm token is #ffb066.
    expect(eyebrow.get("color")).toBe("var(--hh-color-warm)");
    expect(theme).toMatch(/--hh-color-warm:\s*#ffb066/);
    const headline = decls(".trade-verdict-headline");
    expect(headline.get("font-family")).toBe("var(--hh-font-family-heading)");
    expect(headline.get("font-weight")).toBe("600");
    expect(headline.get("font-size")).toBe("1.625rem");
    expect(headline.get("line-height")).toBe("1.25");
    const body = decls(".trade-verdict-body");
    expect(body.get("font-size")).toBe("0.9375rem");
    expect(body.get("line-height")).toBe("1.5");
    expect(body.get("color")).toBe("#d8cde6");
  });

  it("uses no order and no -reverse in the card rules", () => {
    const own = blocks.filter((b) => b.selector.includes("trade-verdict"));
    expect(own.length).toBeGreaterThan(0);
    const text = own.map((b) => b.body).join("\n");
    expect(text).not.toMatch(/(^|[;{\s])order\s*:/);
    expect(text).not.toMatch(/-reverse/);
  });
});

const channel = (v: number): number => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};
const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16)));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
};
const ratio = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

describe("Verdict_Card contrast (Requirement 136, 133.2)", () => {
  // Hand-worked (channel = ((v / 255 + 0.055) / 1.055) ^ 2.4):
  //   #2b1a10 (lightest): R 0.0242, G 0.0104, B 0.0052, L = 0.2126 x 0.0242 + 0.7152 x 0.0104 + 0.0722 x 0.0052 = 0.0129.
  //   #1c1530 (darkest):  L = 0.0099.
  //   #d8cde6: R 0.6867, G 0.6104, B 0.7910, L = 0.1460 + 0.4366 + 0.0571 = 0.6397.
  //   #ffb066: R 1, G 0.4344, B 0.1329, L = 0.2126 + 0.3107 + 0.0096 = 0.5329.
  //   Worst case is on the lightest colour, 0.0129:
  //   #d8cde6: (0.6397 + 0.05) / (0.0129 + 0.05) = 0.6897 / 0.0629 = 10.96 to 1.
  //   #ffb066: (0.5329 + 0.05) / 0.0629 = 9.27 to 1.
  it("gives #d8cde6 and #ffb066 at least 4.5 to 1 on both gradient colours", () => {
    for (const fg of ["#d8cde6", "#ffb066"]) {
      for (const bg of ["#2b1a10", "#1c1530"]) {
        expect(ratio(fg, bg), fg + " on " + bg).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(ratio("#d8cde6", "#2b1a10")).toBeCloseTo(10.96, 1);
    expect(ratio("#ffb066", "#2b1a10")).toBeCloseTo(9.27, 1);
  });

  it("gives the white headline at least 4.5 to 1 on the lightest gradient colour", () => {
    // White L = 1, so (1 + 0.05) / (0.0129 + 0.05) = 16.7 to 1.
    expect(ratio("#ffffff", "#2b1a10")).toBeGreaterThanOrEqual(4.5);
  });
});
