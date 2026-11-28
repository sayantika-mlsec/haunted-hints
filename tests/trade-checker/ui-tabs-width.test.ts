import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 82 / task 9.56: the Trade tab bar is only as wide as its tabs.
const text = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const shell = readTextFile("../../skeleton/shell.css", import.meta.url);
const blocks = cssBlocks(text);

describe("Trade tab bar width (Requirement 82)", () => {
  // Hand-worked: three tabs 6rem + 5rem + 9rem = 20rem. Two gaps of 0.5rem = 1rem.
  // Padding 0.25rem on two sides = 0.5rem. Border 1px on two sides = 2px.
  // Bar = 20rem + 1rem + 0.5rem + 2px = 21.5rem + 2px, not the 40rem of the nav.
  // With box-sizing: border-box and width: fit-content, the used width is that sum.
  // max-width: 100% caps it at the nav width on a narrow screen, where the tabs wrap inside the bar.
  it("sets width: fit-content, max-width: 100% and box-sizing: border-box on .trade-tabs", () => {
    const bar = blocks.find((b) => b.selector === ".trade-tabs" && !b.media);
    expect(bar).toBeDefined();
    const d = declarationsOf(bar?.body ?? "");
    expect(d.find(([p]) => p === "width")?.[1]).toBe("fit-content");
    expect(d.find(([p]) => p === "max-width")?.[1]).toBe("100%");
    expect(d.find(([p]) => p === "box-sizing")?.[1]).toBe("border-box");
    expect(d.find(([p]) => p === "display")?.[1]).toBe("flex");
    expect(d.find(([p]) => p === "flex-wrap")?.[1]).toBe("wrap");
  });

  // Hand-worked: the nav keeps `flex: 1 1 auto` (that is why the bar needed its own width), and the
  // 90rem rule keeps the centred, nowrap nav. skeleton/shell.css is not edited.
  it("leaves .hh-shell__nav in skeleton/shell.css as it was", () => {
    expect(shell).toMatch(/\.hh-shell__nav\s*\{[^}]*flex:\s*1 1 auto;[^}]*flex-wrap:\s*wrap;[^}]*min-width:\s*0;/);
    expect(shell).toMatch(/\.hh-shell__nav\s*\{[^}]*justify-content:\s*center;[^}]*flex-wrap:\s*nowrap;/);
    expect(shell).toContain(".hh-shell__nav :is(div, ol, ul, li, button)");
  });

  it("adds no order and no -reverse, and no width on the tabs", () => {
    expect(text).not.toMatch(/(^|[\s;{])order\s*:/);
    expect(text).not.toContain("-reverse");
    const tab = blocks.find((b) => b.selector === ".trade-tab" && !b.media);
    const d = declarationsOf(tab?.body ?? "");
    expect(d.find(([p]) => p === "min-height")?.[1]).toBe("44px");
    expect(d.find(([p]) => p === "width")).toBeUndefined();
  });
});
