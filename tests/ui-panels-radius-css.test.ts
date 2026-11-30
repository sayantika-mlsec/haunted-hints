import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";
// Task 10.8, Requirement 88.1 to 88.6 and 88.8: radius, border width and padding, read from the CSS text.
//
// Hand-worked: 1.25rem x 16px = 20px (panel), 1rem = 16px (tile), 0.875rem = 14px (box), 0.75rem = 12px, 0.625rem = 10px.
// Padding 1.5rem = 24px for the Stage and Card, 1.75rem = 28px for the Physics Card. Gap 1.125rem = 18px (allowed 18px to 20px).
// Shadow: 140px blur, 40px spread, 85% black = rgba(0, 0, 0, 0.85).
const theme = cssBlocks(readTextFile("../skeleton/theme.css", import.meta.url));
const shell = cssBlocks(readTextFile("../skeleton/shell.css", import.meta.url));
const physics = cssBlocks(readTextFile("../apps/physics/src/physics.css", import.meta.url));
const trade = cssBlocks(readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url));

function declarations(blocks: ReturnType<typeof cssBlocks>, selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.media === null && x.selector.split(",").map((s) => s.trim()).includes(selector))) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

const THIN_BORDER = "var(--hh-border-thin) solid var(--hh-color-panel-border)";

describe("panel radius tokens (Requirement 88.1 to 88.4)", () => {
  const root = declarations(theme, ".hh-root");
  test.each([
    ["--hh-radius-panel", "1.25rem"],
    ["--hh-radius-tile", "1rem"],
    ["--hh-radius-box", "0.875rem"],
    ["--hh-radius-control-large", "0.75rem"],
    ["--hh-radius-control", "0.625rem"],
    ["--hh-border-thin", "1px"],
  ])("%s is %s", (name, value) => {
    expect(root.get(name)).toBe(value);
  });
});

describe("Stage and Card panels in shell.css (Requirement 88.1)", () => {
  const panel = declarations(shell, ".hh-shell__stage");
  test("the Stage and Card share one rule with the panel radius, a thin border, padding and gap", () => {
    const card = declarations(shell, ".hh-shell__card");
    for (const p of ["border-radius", "border", "padding", "gap", "--hh-panel-padding"]) expect(card.get(p), p).toBe(panel.get(p));
    expect(panel.get("border-radius")).toBe("var(--hh-radius-panel)");
    expect(panel.get("border")).toBe(THIN_BORDER);
    expect(panel.get("--hh-panel-padding")).toBe("1.5rem");
    expect(panel.get("padding")).toBe("var(--hh-panel-padding)");
    const gap = /^(\d+(?:\.\d+)?)rem$/.exec(panel.get("gap") ?? "");
    expect(gap).not.toBeNull();
    expect(Number(gap?.[1])).toBeGreaterThanOrEqual(1.125);
    expect(Number(gap?.[1])).toBeLessThanOrEqual(1.25);
  });
});

describe("Physics panels (Requirement 88.1, 88.3 to 88.6)", () => {
  test("the Physics Card padding is 1.75rem", () => {
    expect(declarations(physics, ".hh-shell .hh-shell__card").get("--hh-panel-padding")).toBe("1.75rem");
  });
  test("the Stage uses the stage token and the stage border token", () => {
    const d = declarations(physics, ".hh-shell .hh-shell__stage");
    expect(d.get("background")).toBe("var(--hh-color-stage)");
    expect(d.get("border-color")).toBe("var(--hh-color-stage-border)");
  });
  test("the Card draws no second panel border", () => {
    expect(declarations(physics, ".hh-physics-practise").get("border")).toBe("0");
  });
  test("inner boxes use the box radius", () => {
    for (const s of [
      ".hh-physics-practise .hh-feedback__message",
      ".hh-physics-practise .hh-feedback__hint",
      ".hh-physics-practise .hh-feedback__misconception",
    ]) {
      expect(declarations(physics, s).get("border-radius"), s).toBe("var(--hh-radius-box)");
    }
    // Task 10.21, Requirement 99.2: the status chip leaves the box-radius group and has the control radius, 0.625rem.
    expect(declarations(physics, ".hh-physics-stage__status").get("border-radius")).toBe("var(--hh-radius-control)");
  });
  test("answer fields use 0.75rem and buttons 0.625rem", () => {
    expect(declarations(physics, ".hh-physics-practise .hh-select").get("border-radius")).toBe("var(--hh-radius-control-large)");
    expect(declarations(physics, ".hh-physics-practise .hh-button").get("border-radius")).toBe("var(--hh-radius-control)");
  });
  test("the inner shadow is 140px blur, 40px spread, 85% black, drawn by the panel, and the shade ignores the pointer", () => {
    // Changed for Requirement 167: the panel draws the shadow, the empty shade element draws none.
    expect(declarations(physics, ".hh-shell .hh-shell__stage").get("box-shadow")).toBe("var(--hh-physics-stage-shadow)");
    const d = declarations(physics, ".hh-physics-stage__shade");
    expect(d.has("box-shadow")).toBe(false);
    expect(d.get("pointer-events")).toBe("none");
    expect(declarations(physics, ".hh-root").get("--hh-physics-stage-shadow")).toBe("inset 0 0 140px 40px rgba(0, 0, 0, 0.85)");
  });
});

describe("Trade panels (Requirement 88.2)", () => {
  test.each([".trade-tile", ".trade-ladder-checks", ".trade-histogram"])("%s has the tile radius and a thin border", (s) => {
    const d = declarations(trade, s);
    expect(d.get("border-radius")).toBe("var(--hh-radius-tile)");
    expect(d.get("border")).toBe(THIN_BORDER);
  });
});
