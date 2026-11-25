import { describe, expect, it } from "vitest";
import { isStopTooTight } from "../../apps/trade-checker/src/stop-too-tight";

describe("isStopTooTight", () => {
  it("is true when the cost is exactly 1R", () => {
    // Cost 100, 1R 100: 100 >= 100, so too tight.
    expect(isStopTooTight(100, 100)).toBe(true);
  });
  it("is true when the cost is a little above 1R", () => {
    // Cost 100.01, 1R 100: 100.01 >= 100, so too tight.
    expect(isStopTooTight(100.01, 100)).toBe(true);
  });
  it("is false when the cost is a little below 1R", () => {
    // Cost 99.99, 1R 100: 99.99 < 100, so not too tight.
    expect(isStopTooTight(99.99, 100)).toBe(false);
  });
  it("is true when 1R is zero", () => {
    // 1R 0 (stop equals buy price): no R figure exists, so too tight.
    expect(isStopTooTight(0, 0)).toBe(true);
    expect(isStopTooTight(5, 0)).toBe(true);
  });
  it("is true when 1R is below zero", () => {
    // 1R -10 (stop above buy price): too tight.
    expect(isStopTooTight(1, -10)).toBe(true);
  });
  it("is true when 1R is not a number", () => {
    expect(isStopTooTight(1, Number.NaN)).toBe(true);
  });
});
