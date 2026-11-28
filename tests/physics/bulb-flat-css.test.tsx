// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Circuit } from "../../apps/physics/src/circuit/circuit";
import { layoutFor } from "../../apps/physics/src/circuit/layout";
import type { CircuitModel } from "../../apps/physics/src/circuit/types";
import { markerT } from "../fixtures/physics";
import { contrastRatio, cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 101.7: the parts, the state classes and the flat look of the bulb.

afterEach(cleanup);

const css = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const blocks = cssBlocks(css);
const rootDecls = new Map(declarationsOf(blocks.find((b) => b.selector === ".hh-root")?.body ?? ""));
const decl = (selector: string, prop: string): string | undefined =>
  new Map(declarationsOf(blocks.find((b) => b.selector === selector)?.body ?? "")).get(prop);

function bulbOf(state: "dark" | "flicker" | "lit", brightness: "normal" | "bright"): Element {
  const model: CircuitModel = {
    arrangement: "single",
    bulbs: [{ id: "b1", state, brightness, label: { kind: "text", text: "6 \u03A9" } }],
    ammeterText: null,
    batteryLabel: null,
    replayToken: "static",
  };
  const { container } = render(<Circuit model={model} t={markerT} />);
  const bulb = container.querySelector(".hh-bulb");
  if (bulb === null) throw new Error("no bulb");
  return bulb;
}

const count = (bulb: Element, cls: string): number => bulb.querySelectorAll("." + cls).length;

describe("bulb parts", () => {
  it("draws the glass, neck, highlight, two supports, base with two ridges and tip", () => {
    for (const [state, brightness] of [["dark", "normal"], ["flicker", "normal"], ["lit", "normal"], ["lit", "bright"]] as const) {
      const bulb = bulbOf(state, brightness);
      expect(count(bulb, "hh-bulb__glass"), state).toBe(1);
      expect(count(bulb, "hh-bulb__neck"), state).toBe(1);
      expect(count(bulb, "hh-bulb__highlight"), state).toBe(1);
      expect(count(bulb, "hh-bulb__support"), state).toBe(2);
      expect(count(bulb, "hh-bulb__base"), state).toBe(1);
      expect(count(bulb, "hh-bulb__ridge"), state).toBe(2);
      expect(count(bulb, "hh-bulb__tip"), state).toBe(1);
      cleanup();
    }
  });

  it("has a glass of radius 30 and a coiled filament in the lit and dark looks", () => {
    const lit = bulbOf("lit", "normal");
    expect(lit.querySelector(".hh-bulb__glass")?.getAttribute("r")).toBe("30");
    expect(count(lit, "hh-bulb__filament")).toBe(1);
    cleanup();
    expect(count(bulbOf("dark", "normal"), "hh-bulb__filament")).toBe(1);
  });
});

describe("bulb state classes", () => {
  it("keeps the four state class names", () => {
    expect(bulbOf("dark", "normal").getAttribute("class")).toBe("hh-bulb hh-bulb--dark");
    cleanup();
    expect(bulbOf("flicker", "normal").getAttribute("class")).toBe("hh-bulb hh-bulb--flicker");
    cleanup();
    expect(bulbOf("lit", "normal").getAttribute("class")).toBe("hh-bulb hh-bulb--lit");
    cleanup();
    expect(bulbOf("lit", "bright").getAttribute("class")).toBe("hh-bulb hh-bulb--lit hh-bulb--bright");
  });

  it("draws a glow only when the bulb is not dark", () => {
    expect(count(bulbOf("dark", "normal"), "hh-bulb__glow")).toBe(0);
  });
});

describe("bulb flat look", () => {
  it("uses the decided flat colours as tokens", () => {
    expect(rootDecls.get("--hh-physics-bulb-glass-dark")).toBe("#2d2840");
    expect(rootDecls.get("--hh-physics-bulb-glass-outline")).toBe("#a79bc0");
    expect(rootDecls.get("--hh-physics-bulb-glow")).toBe("#ffc861");
    expect(rootDecls.get("--hh-physics-bulb-glow-lit")).toBe("#ffc861");
    expect(rootDecls.get("--hh-physics-bulb-filament")).toBe("#ffb066");
    expect(rootDecls.get("--hh-physics-bulb-base")).toBe("#a59a74");
  });

  it("fills the glass, the glow and the base flat from those tokens", () => {
    expect(decl(".hh-bulb__glass", "fill")).toBe("var(--hh-physics-bulb-glass-dark)");
    expect(decl(".hh-bulb__glass", "stroke")).toBe("var(--hh-physics-bulb-glass-outline)");
    expect(decl(".hh-bulb__glow", "fill")).toBe("var(--hh-physics-bulb-glow)");
    expect(decl(".hh-bulb__filament,\n.hh-bulb__filament-half", "stroke")).toBe("var(--hh-physics-bulb-filament)");
    expect(decl(".hh-bulb__base", "fill")).toBe("var(--hh-physics-bulb-base)");
  });

  it("hides the glow by default and shows it at 0.2 (lit) and 0.4 (bright)", () => {
    expect(decl(".hh-bulb__glow", "opacity")).toBe("0");
    expect(decl(".hh-bulb--lit .hh-bulb__glow", "opacity")).toBe("0.2");
    expect(decl(".hh-bulb--bright .hh-bulb__glow", "opacity")).toBe("0.4");
  });

  it("draws the glow circles at radius 46 (lit) and 56 (bright)", () => {
    const radius = (b: Element): string | null => b.querySelector(".hh-bulb__glow")?.getAttribute("r") ?? null;
    expect(radius(bulbOf("lit", "normal"))).toBe("46");
    cleanup();
    expect(radius(bulbOf("lit", "bright"))).toBe("56");
  });

  it("uses no defs, url(), generated id, gradient or filter in the markup", () => {
    for (const [state, brightness] of [["dark", "normal"], ["flicker", "normal"], ["lit", "normal"], ["lit", "bright"]] as const) {
      const bulb = bulbOf(state, brightness);
      const html = bulb.outerHTML;
      expect(html, state).not.toMatch(/<defs|url\(|\bid=|Gradient|<filter|<style/i);
      cleanup();
    }
  });

  it("keeps one @keyframes, no transition and no url() in the stylesheet", () => {
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(stripped.match(/@keyframes/g) ?? []).toHaveLength(1);
    expect(stripped).not.toMatch(/transition|url\(|gradient/i);
  });
});

const ALL = [
  ["dark", "normal"],
  ["flicker", "normal"],
  ["lit", "normal"],
  ["lit", "bright"],
] as const;

/** The computed glass fill: the last matching rule among the base and state rules wins. */
function glassFill(state: string, bright: boolean): string {
  const token = (name: string): string => rootDecls.get(name) ?? "";
  const ref = (v: string | undefined): string => token((v ?? "").replace(/^var\((.*)\)$/, "$1"));
  if (bright) return ref(decl(".hh-bulb--bright .hh-bulb__glass,\n.hh-bulb--bright .hh-bulb__neck", "fill"));
  if (state === "lit") return ref(decl(".hh-bulb--lit .hh-bulb__glass,\n.hh-bulb--lit .hh-bulb__neck", "fill"));
  if (state === "dark") return ref(decl(".hh-bulb--dark .hh-bulb__glass", "fill"));
  return ref(decl(".hh-bulb__glass", "fill"));
}

const orderOf = (bulb: Element, cls: string): number =>
  Array.from(bulb.children).findIndex((c) => c.classList.contains(cls));

describe("bulb repair: glow behind, opaque glass, halos", () => {
  it("draws the glow and halos before the neck, glass and everything else", () => {
    for (const [state, brightness] of [["flicker", "normal"], ["lit", "normal"], ["lit", "bright"]] as const) {
      const bulb = bulbOf(state, brightness);
      const behind = Array.from(bulb.children).filter(
        (c) => c.classList.contains("hh-bulb__glow") || c.classList.contains("hh-bulb__halo"),
      );
      expect(behind.length, state).toBeGreaterThan(0);
      // The first children of the group are exactly the glow and halo circles.
      expect(Array.from(bulb.children).slice(0, behind.length), state).toEqual(behind);
      for (const cls of ["hh-bulb__neck", "hh-bulb__glass", "hh-bulb__highlight", "hh-bulb__filament", "hh-bulb__base", "hh-bulb__label"]) {
        const at = orderOf(bulb, cls);
        if (at >= 0) expect(at, state + " " + cls).toBeGreaterThanOrEqual(behind.length);
      }
      cleanup();
    }
  });

  it("gives glass flat opaque colours per state", () => {
    expect(glassFill("dark", false)).toBe("#2d2840");
    expect(glassFill("flicker", false)).toBe("#2d2840");
    expect(glassFill("lit", false)).toBe("#ffd98a");
    expect(glassFill("lit", true)).toBe("#fff0b8");
    expect(decl(".hh-bulb__neck", "fill")).toBe("var(--hh-physics-bulb-glass-dark)");
    expect(decl(".hh-bulb--dark .hh-bulb__neck", "fill")).toBe("var(--hh-physics-bulb-glass-dark)");
  });

  it("uses no fill-opacity in the bulb rules and none below 1 anywhere on the glass", () => {
    const bulbRules = blocks.filter((b) => b.selector.includes(".hh-bulb"));
    for (const b of bulbRules) expect(b.body, b.selector).not.toMatch(/fill-opacity/);
  });

  it("reads the lit filament clearly on the lit and bright glass", () => {
    // Relative luminance L = 0.2126 R + 0.7152 G + 0.0722 B, with each channel linearised.
    // Filament #5a2d00: R 90/255 = 0.353 -> 0.102; G 45/255 = 0.176 -> 0.026; B 0.
    //   L = 0.2126 * 0.102 + 0.7152 * 0.026 = 0.0405.
    // Glass #ffd98a: R 1 -> 1; G 217/255 = 0.851 -> 0.694; B 138/255 = 0.541 -> 0.254.
    //   L = 0.2126 + 0.4964 + 0.0184 = 0.7274. Ratio = (0.7274 + 0.05) / (0.0405 + 0.05) = 8.6.
    // Glass #fff0b8: G 240/255 = 0.941 -> 0.871; B 184/255 = 0.722 -> 0.479.
    //   L = 0.2126 + 0.6232 + 0.0346 = 0.8704. Ratio = (0.8704 + 0.05) / (0.0405 + 0.05) = 10.2.
    const filament = rootDecls.get("--hh-physics-bulb-filament-lit") ?? "";
    expect(decl(".hh-bulb--lit .hh-bulb__filament", "stroke")).toBe("var(--hh-physics-bulb-filament-lit)");
    expect(contrastRatio(filament, "#ffd98a")).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(filament, "#fff0b8")).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(filament, "#ffd98a")).toBeCloseTo(8.6, 0);
    // The dark filament stroke (#8a7aa3) stays readable on the flat dark glass (#2d2840).
    expect(contrastRatio("#8a7aa3", "#2d2840")).toBeGreaterThanOrEqual(3);
    // The highlight arc stays visible on the lit glass.
    const highlight = rootDecls.get("--hh-physics-bulb-highlight-lit") ?? "";
    expect(contrastRatio(highlight, "#ffd98a")).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(highlight, "#fff0b8")).toBeGreaterThanOrEqual(3);
  });

  it("draws two halos only when lit, larger than the glow", () => {
    expect(count(bulbOf("dark", "normal"), "hh-bulb__halo")).toBe(0);
    cleanup();
    expect(count(bulbOf("flicker", "normal"), "hh-bulb__halo")).toBe(0);
    cleanup();
    for (const brightness of ["normal", "bright"] as const) {
      const bulb = bulbOf("lit", brightness);
      expect(count(bulb, "hh-bulb__halo"), brightness).toBe(2);
      const glowR = Number(bulb.querySelector(".hh-bulb__glow")?.getAttribute("r"));
      for (const halo of Array.from(bulb.querySelectorAll(".hh-bulb__halo"))) {
        expect(Number(halo.getAttribute("r")), brightness).toBeGreaterThan(glowR);
      }
      cleanup();
    }
    const radii = (b: Element): number[] =>
      Array.from(b.querySelectorAll(".hh-bulb__halo")).map((h) => Number(h.getAttribute("r")));
    expect(radii(bulbOf("lit", "normal"))).toEqual([62, 54]);
    cleanup();
    expect(radii(bulbOf("lit", "bright"))).toEqual([76, 66]);
  });

  it("makes halos fainter than the glow, with bright halos stronger than lit ones", () => {
    const op = (s: string): number => Number(decl(s, "opacity"));
    expect(decl(".hh-bulb__halo", "opacity")).toBe("0");
    expect(decl(".hh-bulb__halo", "pointer-events")).toBe("none");
    for (const part of ["inner", "outer"]) {
      const lit = op(".hh-bulb--lit .hh-bulb__halo--" + part);
      const bright = op(".hh-bulb--bright .hh-bulb__halo--" + part);
      expect(lit).toBeGreaterThan(0);
      expect(lit).toBeLessThan(op(".hh-bulb--lit .hh-bulb__glow"));
      expect(bright).toBeLessThan(op(".hh-bulb--bright .hh-bulb__glow"));
      expect(bright).toBeGreaterThan(lit);
    }
  });

  it("uses no gradient, defs, url(), filter or id in the bulb markup and bulb rules", () => {
    for (const [state, brightness] of ALL) {
      expect(bulbOf(state, brightness).outerHTML, state).not.toMatch(/<defs|url\(|\bid=|Gradient|<filter/i);
      cleanup();
    }
    for (const b of blocks.filter((x) => x.selector.includes(".hh-bulb"))) {
      expect(b.body, b.selector).not.toMatch(/gradient|url\(|filter/i);
    }
  });
});

describe("bulb geometry", () => {
  it("puts the base below the glass and the label below the base and tip", () => {
    // Series bulb at y 80: glass bottom 80 + 30 = 110, base top 110 + 4 = 114, base bottom 124,
    // tip bottom 128. The label baseline is 80 + 80 = 160, so its top is 160 - 30.4 = 129.6 > 128.
    const g = layoutFor("series", 1, { idealLines: 1, ammeter: false }).bulbs[0]!;
    expect(g.r).toBe(30);
    expect(g.glowR).toBe(46);
    expect(g.brightGlowR).toBe(56);
    expect(g.base.y).toBe(114);
    expect(g.base.y + g.base.height).toBe(124);
    expect(g.label.y).toBe(160);
    expect(g.label.y - 0.95 * 32).toBeGreaterThan(128);
  });
});
