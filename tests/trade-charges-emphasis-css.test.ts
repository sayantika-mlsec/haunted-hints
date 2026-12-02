import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";
// Charges tables emphasis, read from the CSS text of trade-checker.css (jsdom has no layout).
// Hand-worked: 1.25rem is 1.25 x 16 = 20px, larger than the 16px base. A zero charge is below 0.5 x 10^-2 = 0.005.
const css = readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css).filter((b) => b.media === null);
const norm = (s: string): string => s.replace(/\s+/g, " ").trim();
const decl = (selector: string, property: string): string | undefined =>
  blocks
    .filter((b) => norm(b.selector).split(",").map((s) => s.trim()).includes(selector))
    .flatMap((b) => declarationsOf(b.body))
    .find(([p]) => p === property)?.[1];
describe("Charges tables emphasis", () => {
  test("a zero charge row uses the muted text colour and is never hidden", () => {
    expect(decl(".trade-charge-zero td", "color")).toBe("var(--hh-color-muted-text)");
    expect(decl(".trade-charge-zero th", "color")).toBe("var(--hh-color-muted-text)");
    expect(decl(".trade-charge-zero td", "display")).toBeUndefined();
  });
  test("the sell-side group has space above its first row", () => {
    expect(decl(".trade-charge-group-sell > .trade-charge-line-first > td", "padding-top")).toBe("calc(var(--hh-space-unit) * 2)");
  });
  test("side totals have a stage-colour band, the round-trip total a stronger one with a larger value", () => {
    expect(decl(".trade-charge-total-side", "background")).toContain("var(--hh-color-stage)");
    expect(decl(".trade-charge-total-round", "background")).toBe("var(--hh-color-stage)");
    expect(decl(".trade-charge-total-round td", "font-size")).toBe("1.25rem");
    expect(decl(".trade-charge-total td", "font-weight")).toBe("bold");
  });
  test("the CSS has no :first-child (ui-stone-area-css forbids it)", () => {
    expect(css).not.toMatch(/:first-child/);
  });
  test("buy lines have a faint violet-blue tint, sell lines a faint orange tint, neither green, red or amber", () => {
    const buy = decl(".trade-charge-group-buy > .trade-charge-line", "background") ?? "";
    const sell = decl(".trade-charge-group-sell > .trade-charge-line", "background") ?? "";
    expect(buy).toBe("color-mix(in srgb, var(--hh-color-border) 10%, transparent)");
    expect(sell).toBe("color-mix(in srgb, var(--hh-color-primary) 10%, transparent)");
    for (const v of [buy, sell]) expect(v).not.toMatch(/correct|chart-loss|breakeven|ffc861|ff4d4d/);
  });
  test("amounts are end-aligned with tabular figures", () => {
    expect(decl(".trade-charges td", "text-align")).toBe("end");
    expect(decl(".trade-charges td", "font-variant-numeric")).toBe("tabular-nums");
  });
});
