import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Fix A (Requirement 173): the Stage panel does not follow the height of the Card on Practise.
// jsdom has no layout, so the CSS text is read. The hand check at 1536x730 is for the user (task 8).
//
// Hand-worked:
//   min-height 36.875rem x 16 = 590px.
//   Two columns need the Stage basis, the gap and the Card basis to fit in the Shell:
//     35rem + 1.5rem + 26.25rem = 62.75rem = 62.75 x 16 = 1004px.
//   The Shell is the window less 64px of side padding, so the window is 1004px + 64px = 1068px
//   = 1068 / 16 = 66.75rem.

const shellBlocks = cssBlocks(readTextFile("../../skeleton/shell.css", import.meta.url));
const physicsBlocks = cssBlocks(readTextFile("../../apps/physics/src/physics.css", import.meta.url));

const FIX_A_SELECTOR = ".hh-shell__body:has(.hh-physics-practise) > .hh-shell__stage";

function value(body: string, property: string): string | undefined {
  return declarationsOf(body).find(([p]) => p === property)?.[1];
}

describe("steady Stage on Practise (Requirement 173)", () => {
  test("the cause is still there: .hh-shell__body has align-items: stretch", () => {
    const body = shellBlocks.find((b) => b.selector === ".hh-shell__body" && b.media === null);
    expect(value(body?.body ?? "", "align-items")).toBe("stretch");
  });

  test("the new rule declares align-self: flex-start, min-height: 36.875rem, position: sticky and top: 1rem, and nothing else", () => {
    const rule = physicsBlocks.find((b) => b.selector === FIX_A_SELECTOR);
    expect(rule).not.toBeUndefined();
    expect(declarationsOf(rule?.body ?? "")).toEqual([
      ["align-self", "flex-start"],
      ["min-height", "36.875rem"],
      ["position", "sticky"],
      ["top", "1rem"],
    ]);
    // 36.875 x 16 = 590 (36 x 16 = 576, 0.875 x 16 = 14, 576 + 14 = 590).
    expect(36.875 * 16).toBe(590);
  });

  test("the rule sits inside @media (min-width: 66.75rem)", () => {
    const rule = physicsBlocks.find((b) => b.selector === FIX_A_SELECTOR);
    expect(rule?.media).toBe("(min-width: 66.75rem)");
    // 35 + 1.5 + 26.25 = 62.75rem = 1004px; 1004 + 64 = 1068px = 66.75rem.
    expect(35 + 1.5 + 26.25).toBe(62.75);
    expect(62.75 * 16).toBe(1004);
    expect(1004 + 64).toBe(1068);
    expect(1068 / 16).toBe(66.75);
  });

  test("the selector starts at .hh-shell__body, reaches .hh-shell__stage and is scoped by :has(.hh-physics-practise)", () => {
    const parts = FIX_A_SELECTOR.split(">").map((s) => s.trim());
    expect(parts[0]?.startsWith(".hh-shell__body")).toBe(true);
    expect(parts[0]).toContain(":has(.hh-physics-practise)");
    expect(parts[1]).toBe(".hh-shell__stage");
  });

  test("no rule that sets align-self or min-height on the Stage matches Predict or Observe", () => {
    // Predict and Observe have no .hh-physics-practise in the Card, so only :has(.hh-physics-practise) rules may set them.
    const stageRules = physicsBlocks.filter((b) => b.selector.includes(".hh-shell__stage"));
    const setting = stageRules.filter((b) => {
      const names = declarationsOf(b.body).map(([p]) => p);
      return names.includes("align-self") || names.includes("min-height");
    });
    expect(setting.map((b) => b.selector)).toEqual([FIX_A_SELECTOR]);
  });

  test("physics.css adds no transition and no -reverse", () => {
    const all = physicsBlocks.map((b) => b.body).join("\n");
    expect(all).not.toMatch(/transition/);
    expect(all).not.toMatch(/-reverse/);
    // The Fix A rule has no order.
    const rule = physicsBlocks.find((b) => b.selector === FIX_A_SELECTOR);
    expect(declarationsOf(rule?.body ?? "").map(([p]) => p)).not.toContain("order");
  });
});
