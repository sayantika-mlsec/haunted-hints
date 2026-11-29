import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 11.1, Requirement 134 and 133.2: header tabs without a border on the unselected tab.
// CSS-text checks only: jsdom has no layout.
const text = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(text);

function decls(selector: string, narrow = false): Array<[string, string]> {
  return blocks
    .filter((b) => b.selector === selector && (narrow ? b.media === "(max-width: 40rem)" : b.media === null))
    .flatMap((b) => declarationsOf(b.body));
}
const get = (list: Array<[string, string]>, name: string) => list.find(([p]) => p === name)?.[1];

describe("unselected tab (row 9, Requirement 134.2)", () => {
  it("has no border, a transparent background, the control text token and weight 500", () => {
    // Mockup: border none, background transparent, colour #cfc4e2 (= --hh-color-control-text), 500.
    const tab = decls(".trade-tab");
    expect(get(tab, "border")).toBe("0");
    expect(get(tab, "background")).toBe("transparent");
    expect(get(tab, "color")).toBe("var(--hh-color-control-text)");
    expect(get(tab, "font-weight")).toBe("500");
  });

  it("is 15px (0.9375rem), with the radius of the selected tab", () => {
    // Mockup: 500 15px, radius 10px = 0.625rem. 0.9375 x 16 = 15px.
    expect(get(decls(".trade-tabs .trade-tab"), "font-size")).toBe("0.9375rem");
    expect(get(decls(".trade-tab"), "border-radius")).toBe("0.625rem");
    expect(get(decls(".trade-tab-active"), "border-radius")).toBeUndefined();
  });

  it("has the same padding as the selected tab (no padding of its own on the selected tab)", () => {
    // Mockup: padding 0 22px = 0 1.375rem from 40rem.
    expect(get(decls(".trade-tab-active"), "padding")).toBeUndefined();
    expect(text).toMatch(/@media \(min-width: 40rem\)\s*\{\s*\.trade-tab \{\s*padding: 0 1\.375rem;/);
  });
});

describe("selected tab (row 8)", () => {
  it("keeps the primary fill, the button text colour, weight 600 and 44px height", () => {
    // Mockup: fill #ff9a3c, text #1a1208, 600 15px, min-height 44px.
    const active = decls(".trade-tab-active");
    expect(get(active, "background")).toBe("var(--hh-color-primary)");
    expect(get(active, "color")).toBe("var(--hh-color-on-primary)");
    expect(get(active, "font-weight")).toBe("600");
    expect(get(active, "font-size")).toBe("0.9375rem");
    expect(get(decls(".trade-tab"), "min-height")).toBe("44px");
  });
});

describe("tab bar (row 7) and header rows 10, 11", () => {
  it("keeps fit-content width, max-width 100%, border-box, padding 0.25rem and radius 0.875rem", () => {
    // Mockup: padding 4px = 0.25rem, radius 14px = 0.875rem, border 1px #2f2547 (--hh-color-panel-border).
    const bar = decls(".trade-tabs");
    expect(get(bar, "width")).toBe("fit-content");
    expect(get(bar, "max-width")).toBe("100%");
    expect(get(bar, "box-sizing")).toBe("border-box");
    expect(get(bar, "padding")).toBe("0.25rem");
    expect(get(bar, "border-radius")).toBe("0.875rem");
    expect(get(bar, "border")).toBe("var(--hh-border-thin) solid var(--hh-color-panel-border)");
  });

  it("keeps the market buttons (row 10): gap 6px, 10px radius, 14px text, 500 and 600 weights", () => {
    // Mockup: gap 6px = 0.375rem; radius 10px; 500 14px unselected; 600 selected; padding 0 16px.
    expect(get(decls(".trade-market-group"), "gap")).toBe("0.375rem");
    const button = decls(".trade-market-button");
    expect(get(button, "border-radius")).toBe("0.625rem");
    expect(get(button, "font-size")).toBe("0.875rem");
    expect(get(button, "font-weight")).toBe("500");
    expect(get(button, "padding")).toBe("0 1rem");
    expect(get(button, "background")).toBe("transparent");
    expect(get(decls(".trade-market-active"), "font-weight")).toBe("600");
    expect(get(decls(".trade-market-active"), "color")).toBe("var(--hh-color-selected-text)");
  });
});

describe("tab rules", () => {
  it("use no order and no reverse direction", () => {
    for (const b of blocks.filter((x) => /^\.trade-tabs?\b/.test(x.selector))) {
      for (const [prop, value] of declarationsOf(b.body)) {
        expect(prop).not.toBe("order");
        expect(value).not.toContain("-reverse");
      }
    }
  });
});
