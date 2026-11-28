import { describe, expect, test } from "vitest";
import { cssBlocks, contrastRatio, declarationsOf, readTextFile } from "../helpers/css";
// Task 10.20, Requirement 98: the Stage caption, the Assumptions pill, and the circuit without its own box.
//
// Contrast working (WCAG 2.x: channel c = byte / 255, linear = c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055)^2.4,
// L = 0.2126 R + 0.7152 G + 0.0722 B, ratio = (L1 + 0.05) / (L2 + 0.05)).
// Stage token #0b0813: R 11 -> 0.00334, G 8 -> 0.00243, B 19 -> 0.00649.
//   L = 0.2126 x 0.00334 + 0.7152 x 0.00243 + 0.0722 x 0.00649 = 0.00071 + 0.00174 + 0.00047 = 0.00292.
//   L + 0.05 = 0.05292.
// Wire #8d80a8: L about 0.241, so (0.241 + 0.05) / 0.05292 = 5.5.
// Outline #f5f0e8: L about 0.871, so (0.871 + 0.05) / 0.05292 = 17.4, quoted as 17.5.
// Dim outline #8a7aa3: L about 0.220, so (0.220 + 0.05) / 0.05292 = 5.1.
// Each is at least 3 to 1, the least a graphic needs.
const css = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const theme = readTextFile("../../skeleton/theme.css", import.meta.url);
const physics = cssBlocks(css);

function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of physics.filter((x) => x.media === null && x.selector.split(",").map((s) => s.trim()).includes(selector))) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("Stage caption (Requirement 98.2)", () => {
  const caption = declarations(".hh-physics-stage__caption");
  test("heading face, 0.9375rem, muted token", () => {
    expect(caption.get("font-family")).toBe("var(--hh-font-family-heading)");
    expect(caption.get("font-size")).toBe("0.9375rem");
    expect(caption.get("color")).toBe("var(--hh-color-muted-text)");
  });
});

describe("Assumptions pill (Requirement 98.3)", () => {
  const pill = declarations(".hh-physics-assumptions-button");
  test("radius 999px, 1px control border, background #17112a, control text token", () => {
    // The 999px lives in the .hh-root token, because theme-css.test.ts allows no px outside .hh-root.
    expect(pill.get("border-radius")).toBe("var(--hh-physics-pill-radius)");
    expect(/--hh-physics-pill-radius:\s*999px;/.test(css)).toBe(true);
    expect(pill.get("border")).toBe("var(--hh-border-thin) solid var(--hh-color-control-border)");
    // The literal lives in the .hh-root token, because theme-css.test.ts allows no literal colour elsewhere.
    expect(pill.get("background")).toBe("var(--hh-physics-pill-background)");
    expect(/--hh-physics-pill-background:\s*#17112a;/.test(css)).toBe(true);
    expect(pill.get("color")).toBe("var(--hh-color-control-text)");
  });
  test("weight 500, size 0.8125rem, 44px tall (2.75rem x 16px), no transition", () => {
    expect(pill.get("font-weight")).toBe("500");
    expect(pill.get("font-size")).toBe("0.8125rem");
    // 2.75rem x 16px = 44px; theme-css.test.ts allows no px outside .hh-root.
    expect(pill.get("height")).toBe("2.75rem");
    expect(pill.get("min-height")).toBe("2.75rem");
    expect(pill.has("transition")).toBe(false);
  });
  test("the thin border token is 1px", () => {
    expect(/--hh-border-thin:\s*1px/.test(theme)).toBe(true);
  });
  test("the wrapper sits at the top right of the Stage panel", () => {
    const wrap = declarations(".hh-physics-assumptions");
    expect(wrap.get("position")).toBe("absolute");
    expect(wrap.get("top")).toBe("var(--hh-panel-padding)");
    expect(wrap.get("right")).toBe("var(--hh-panel-padding)");
  });
  test("the span before the label is empty and aria-hidden, and the CSS draws it", () => {
    const src = readTextFile("../../apps/physics/src/stage/assumptions-button.tsx", import.meta.url);
    expect(src).toContain('<span className="hh-physics-assumptions-button__mark" aria-hidden="true" />');
    expect(src.indexOf("<span")).toBeLessThan(src.indexOf("{label}"));
    const mark = declarations(".hh-physics-assumptions-button__mark");
    expect(mark.get("width")).toBe("0.5rem");
    expect(mark.get("height")).toBe("0.5rem");
    expect(css).not.toContain("\u2126");
  });
});

describe("the circuit has no box of its own (Requirement 98.1)", () => {
  test(".hh-circuit declares no border and no background", () => {
    const circuit = declarations(".hh-circuit");
    expect([...circuit.keys()].filter((p) => p === "border" || p.startsWith("border-") || p.startsWith("background"))).toEqual([]);
    expect(circuit.get("box-sizing")).toBe("border-box");
    expect(circuit.get("width")).toBe("100%");
  });
});

describe("circuit drawing contrast on the Stage token (Requirement 100.1)", () => {
  test("the Stage token is #0b0813", () => {
    expect(/--hh-color-stage:\s*#0b0813/i.test(theme)).toBe(true);
  });
  test.each([
    ["wire #8d80a8", "#8d80a8", 5.5],
    ["outline #f5f0e8", "#f5f0e8", 17.5],
    ["dim outline #8a7aa3", "#8a7aa3", 5.1],
  ])("%s is at least 3 to 1", (_name, hex, quoted) => {
    const ratio = contrastRatio(hex, "#0b0813");
    expect(ratio).toBeGreaterThanOrEqual(3);
    expect(Math.abs(ratio - quoted)).toBeLessThan(0.15);
  });
});
