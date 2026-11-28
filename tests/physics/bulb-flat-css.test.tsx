// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Circuit } from "../../apps/physics/src/circuit/circuit";
import { layoutFor } from "../../apps/physics/src/circuit/layout";
import type { CircuitModel } from "../../apps/physics/src/circuit/types";
import { markerT } from "../fixtures/physics";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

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
