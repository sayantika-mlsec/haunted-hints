import { describe, expect, it } from "vitest";
import { boundBlownOut } from "../skeleton/src/ui/candle-row";
import { boundGhostLevel } from "../skeleton/src/ui/hint-ghost";

describe("boundBlownOut", () => {
  it("raises a negative used count to 0", () => {
    // Budget 5, used -2: max(-2, 0) = 0, then min(0, 5) = 0.
    expect(boundBlownOut(-2, 5)).toBe(0);
  });

  it("keeps a used count inside the budget", () => {
    // Budget 5, used 3: max(3, 0) = 3, then min(3, 5) = 3.
    expect(boundBlownOut(3, 5)).toBe(3);
  });

  it("limits a used count above the budget to the budget", () => {
    // Budget 5, used 7: max(7, 0) = 7, then min(7, 5) = 5.
    expect(boundBlownOut(7, 5)).toBe(5);
  });

  it("returns the budget when used equals the budget", () => {
    // Budget 5, used 5: max(5, 0) = 5, then min(5, 5) = 5.
    expect(boundBlownOut(5, 5)).toBe(5);
  });

  it("returns 0 when the budget is 0", () => {
    // Budget 0, used 3: max(3, 0) = 3, then min(3, max(0, 0) = 0) = 0.
    expect(boundBlownOut(3, 0)).toBe(0);
    // Budget 0, used 0: min(0, 0) = 0.
    expect(boundBlownOut(0, 0)).toBe(0);
  });
});

describe("boundGhostLevel", () => {
  it("raises level 0 to 1", () => {
    // Level 0: trunc(0) = 0, max(0, 1) = 1, then min(1, 3) = 1.
    expect(boundGhostLevel(0)).toBe(1);
  });

  it("keeps level 1", () => {
    // Level 1: max(1, 1) = 1, then min(1, 3) = 1.
    expect(boundGhostLevel(1)).toBe(1);
  });

  it("keeps level 2", () => {
    // Level 2: max(2, 1) = 2, then min(2, 3) = 2.
    expect(boundGhostLevel(2)).toBe(2);
  });

  it("keeps level 3", () => {
    // Level 3: max(3, 1) = 3, then min(3, 3) = 3.
    expect(boundGhostLevel(3)).toBe(3);
  });

  it("limits level 4 to 3", () => {
    // Level 4: max(4, 1) = 4, then min(4, 3) = 3.
    expect(boundGhostLevel(4)).toBe(3);
  });

  it("raises a negative level to 1", () => {
    // Level -2: max(-2, 1) = 1, then min(1, 3) = 1.
    expect(boundGhostLevel(-2)).toBe(1);
  });
});
