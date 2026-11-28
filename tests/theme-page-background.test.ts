import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Page background (Requirements 86.1, 86.4, 86.5, 45.1 to 45.3), CSS text checks.
// jsdom has no layout, so the rules are read as text.
//
// Hand-worked example: the page colour is the token --hh-color-background, #120e1c. The rule
// "html, body" sets it, so the colour covers the whole window and not only the .hh-root column.
// The glow centres are 30% across and 20% down (Physics) and 70% across and 10% down (Trade).

function valueOf(body: string, property: string): string | undefined {
  return declarationsOf(body).find(([name]) => name === property)?.[1];
}

const theme = cssBlocks(readTextFile("../skeleton/theme.css", import.meta.url));
const physics = cssBlocks(readTextFile("../apps/physics/src/physics.css", import.meta.url));
const trade = cssBlocks(readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url));

describe("page background", () => {
  const page = theme.find((b) => b.selector.replace(/\s+/g, " ") === "html, body" && b.media === null);

  it("has one html, body rule in the shared theme", () => {
    expect(page).toBeDefined();
  });

  it("fills the window with the page background token", () => {
    expect(valueOf(page?.body ?? "", "background")).toMatch(/^var\(--hh-color-background\b/);
  });

  it("uses the text token for text", () => {
    expect(valueOf(page?.body ?? "", "color")).toMatch(/^var\(--hh-color-text\b/);
  });

  it("covers the window, not only the .hh-root column", () => {
    expect(page?.selector).toContain("html");
    expect(page?.selector).toContain("body");
  });

  it("keeps the full-height minimum on .hh-root", () => {
    const root = theme.find((b) => b.selector === ".hh-root" && b.media === null);
    expect(root?.body).toMatch(/min-height:\s*100vh/);
    expect(root?.body).toMatch(/min-height:\s*100dvh/);
  });
});

describe("page glow position", () => {
  const at = (blocks: typeof theme) =>
    valueOf(blocks.find((b) => b.selector === ":root")?.body ?? "", "--hh-page-glow-at");

  it("is 30% 20% in the Physics app", () => {
    expect(at(physics)).toBe("30% 20%");
  });

  it("is 70% 10% in the Trade app", () => {
    expect(at(trade)).toBe("70% 10%");
  });
});
