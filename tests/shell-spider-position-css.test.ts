import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";

// Task 10.52 (Requirement 120): the spider hangs just below the Assumptions button.
// The CSS text is read, because jsdom has no layout. The wide and 400px, English and Bengali check is a hand check for the user.
//
// Hand-worked, at 16px per rem, with --hh-panel-padding 1.5rem (shell.css) and --hh-space-unit 0.5rem (ui.css):
//   button bottom from the panel top = panel padding + button height = 1.5rem + 2.75rem = 4.25rem = 68px
//   Stage top from the panel top     = panel padding + Stage margin   = 1.5rem + 0.5rem  = 2rem    = 32px
//   spider top from the Stage top    = 68 - 32 = 36px = 2.25rem = calc(2.75rem - 0.5rem)
// The panel padding cancels, so the declared top does not name it.
const shell = cssBlocks(readTextFile("../skeleton/shell.css", import.meta.url));
const physics = cssBlocks(readTextFile("../apps/physics/src/physics.css", import.meta.url));
const ui = cssBlocks(readTextFile("../skeleton/src/ui/ui.css", import.meta.url));

function decl(blocks: ReturnType<typeof cssBlocks>, selector: string, property: string): string | undefined {
  const rule = blocks.find((b) => b.selector === selector && b.media === null && declarationsOf(b.body).some(([p]) => p === property));
  return declarationsOf(rule?.body ?? "").find(([p]) => p === property)?.[1];
}
const rem = (value: string | undefined): number => {
  const m = /^(-?[\d.]+)rem$/.exec(value ?? "");
  if (m === null) throw new Error("not a rem value: " + String(value));
  return parseFloat(m[1]);
};

const PX = 16;
const panelPadding = rem(decl(shell, ".hh-shell__stage,\n.hh-shell__card", "--hh-panel-padding") ?? decl(shell, ".hh-shell__stage, .hh-shell__card", "--hh-panel-padding"));
const spaceUnit = rem(decl(ui, ":root", "--hh-space-unit") ?? decl(ui, ".hh-root", "--hh-space-unit"));

describe("spider position in shell.css (Requirement 120)", () => {
  test("the source values are read: panel padding 1.5rem and space unit 0.5rem", () => {
    // 1.5rem x 16 = 24px and 0.5rem x 16 = 8px.
    expect(panelPadding * PX).toBe(24);
    expect(spaceUnit * PX).toBe(8);
  });

  test("the Assumptions wrapper is absolute at the panel padding from top and right, and the button is 2.75rem tall", () => {
    // Wrapper top and right are var(--hh-panel-padding) = 24px each. Button height 2.75rem x 16 = 44px.
    expect(decl(physics, ".hh-physics-assumptions", "position")).toBe("absolute");
    expect(decl(physics, ".hh-physics-assumptions", "top")).toBe("var(--hh-panel-padding)");
    expect(decl(physics, ".hh-physics-assumptions", "right")).toBe("var(--hh-panel-padding)");
    expect(decl(physics, ".hh-physics-assumptions-button", "height")).toBe("2.75rem");
  });

  test("the Stage is positioned and has a one-unit top margin", () => {
    // The spider is placed from .hh-physics-stage (position: relative) whose margin is var(--hh-space-unit) 0 = 8px top.
    expect(decl(shell, ".hh-physics-stage", "position")).toBe("relative");
    const margin = [...physics, ...shell]
      .filter((b) => b.selector === ".hh-physics-stage" && b.media === null)
      .flatMap((b) => declarationsOf(b.body))
      .find(([p]) => p === "margin")?.[1];
    expect(margin).toBe("var(--hh-space-unit) 0");
  });

  test("top is calc(2.75rem - var(--hh-space-unit)), which is 36px", () => {
    // 2.75rem - 0.5rem = 2.25rem = 36px from the Stage top.
    expect(decl(shell, ".hh-physics-spider", "top")).toBe("calc(2.75rem - var(--hh-space-unit))");
    expect((2.75 - spaceUnit) * PX).toBe(36);
  });

  test("the declared top is at the button's bottom edge, not above it", () => {
    // Spider top from the panel top = Stage top 32px + 36px = 68px. Button bottom = 24 + 44 = 68px. 68 >= 68, with no gap.
    const buttonBottom = (panelPadding + rem(decl(physics, ".hh-physics-assumptions-button", "height"))) * PX;
    const stageTop = (panelPadding + spaceUnit) * PX;
    const spiderTop = stageTop + (2.75 - spaceUnit) * PX;
    expect(buttonBottom).toBe(68);
    expect(stageTop).toBe(32);
    expect(spiderTop).toBe(68);
    expect(spiderTop).toBeGreaterThanOrEqual(buttonBottom);
    expect(spiderTop - buttonBottom).toBe(0);
  });

  test("right is 0 and stays aligned with the button's right edge", () => {
    // Spider right edge = Stage right edge = panel padding box edge less the panel padding (the Stage fills the panel's content box).
    // Button right edge = wrapper right = panel padding from the panel edge = 24px. Both are 24px in, so right: 0 aligns them.
    expect(decl(shell, ".hh-physics-spider", "right")).toBe("0");
  });

  test("position stays absolute, and the size and pointer rules are unchanged", () => {
    // 3rem x 16 = 48px wide, 4rem x 16 = 64px tall; the spider spans 68px to 132px from the panel top.
    expect(decl(shell, ".hh-physics-spider", "position")).toBe("absolute");
    expect(decl(shell, ".hh-physics-spider", "width")).toBe("3rem");
    expect(decl(shell, ".hh-physics-spider", "height")).toBe("4rem");
    expect(decl(shell, ".hh-physics-spider", "pointer-events")).toBe("none");
  });
});
