import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Page glow (Requirements 86.2, 86.3), CSS text checks. jsdom has no layout, so the rules are read as text.
//
// Hand-worked example: the glow is one radial gradient on html, centred at --hh-page-glow-at
// (30% 20% in Physics, 70% 10% in Trade), from #221a35 to transparent at 60%. The flat colour
// #120e1c is a separate declaration in "html, body". Deleting the glow rule leaves only that flat colour.
// Stacking: .hh-root has "isolation: isolate", so its ::before (fixed, z-index -1) paints above the
// .hh-root own background and below its content. A transparent .hh-root background paints nothing,
// so the cobwebs, mist and bats keep their place.

function valueOf(body: string, property: string): string | undefined {
  return declarationsOf(body).find(([name]) => name === property)?.[1];
}

const theme = cssBlocks(readTextFile("../skeleton/theme.css", import.meta.url));
const physics = cssBlocks(readTextFile("../apps/physics/src/physics.css", import.meta.url));
const trade = cssBlocks(readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url));

const norm = (s: string) => s.replace(/\s+/g, " ");
const top = (selector: string) => theme.filter((b) => norm(b.selector) === selector && b.media === null);
const indexOfRule = (selector: string) => theme.findIndex((b) => norm(b.selector) === selector && b.media === null);

describe("page glow rule", () => {
  const glow = top("html");

  it("is one separate html rule", () => {
    expect(glow).toHaveLength(1);
  });

  it("is the radial gradient from the glow token and the per-app position", () => {
    expect(valueOf(glow[0]?.body ?? "", "background-image")).toBe(
      "radial-gradient(ellipse at var(--hh-page-glow-at), var(--hh-color-page-glow), transparent 60%)",
    );
  });

  it("declares nothing else, so deleting it leaves the flat page", () => {
    expect(declarationsOf(glow[0]?.body ?? "").filter(([n]) => n !== "")).toHaveLength(1);
  });

  it("is not placed in .hh-root::before", () => {
    const before = theme.filter((b) => b.selector.startsWith(".hh-root::before"));
    for (const b of before) expect(b.body).not.toContain("radial-gradient");
  });

  it("comes after the flat colour rule, which would reset it", () => {
    expect(indexOfRule("html")).toBeGreaterThan(indexOfRule("html, body"));
  });
});

describe("glow positions", () => {
  const at = (blocks: typeof theme) =>
    valueOf(blocks.find((b) => b.selector === ":root")?.body ?? "", "--hh-page-glow-at");

  it("is 30% 20% in Physics", () => {
    expect(at(physics)).toBe("30% 20%");
  });

  it("is 70% 10% in Trade", () => {
    expect(at(trade)).toBe("70% 10%");
  });
});

describe("flat colour declared separately", () => {
  it("is in html, body as a background colour and not in the glow rule", () => {
    const flat = top("html, body")[0];
    expect(valueOf(flat?.body ?? "", "background")).toMatch(/^var\(--hh-color-background, #120e1c\)$/);
    expect(valueOf(top("html")[0]?.body ?? "", "background")).toBeUndefined();
  });
});

describe("rules that let the glow show", () => {
  it("makes body transparent, after the html, body rule", () => {
    const body = top("body");
    expect(body).toHaveLength(1);
    expect(valueOf(body[0]?.body ?? "", "background")).toBe("transparent");
    expect(indexOfRule("body")).toBeGreaterThan(indexOfRule("html, body"));
  });

  it("makes .hh-root transparent with a selector that beats the app sheets", () => {
    const root = top("html .hh-root");
    expect(root).toHaveLength(1);
    expect(valueOf(root[0]?.body ?? "", "background")).toBe("transparent");
  });

  it("declares the glow token on :root as well as on .hh-root", () => {
    expect(valueOf(top(":root")[0]?.body ?? "", "--hh-color-page-glow")).toBe("#221a35");
    expect(valueOf(top(".hh-root")[0]?.body ?? "", "--hh-color-page-glow")).toBe("#221a35");
  });
});

describe("backdrop stacking is unchanged", () => {
  it("keeps .hh-root isolated and its ::before fixed at z-index -1", () => {
    expect(valueOf(top(".hh-root")[0]?.body ?? "", "isolation")).toBe("isolate");
    const before = top(".hh-root::before")[0];
    expect(valueOf(before?.body ?? "", "position")).toBe("fixed");
    expect(valueOf(before?.body ?? "", "z-index")).toBe("-1");
  });
});
