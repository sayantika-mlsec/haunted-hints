import { describe, expect, it } from "vitest";
import { boundBlownOut } from "../skeleton/src/ui/candle-row";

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
