import { describe, expect, it } from "vitest";
import { MAX_LABEL_WIDTH, estimateWidth, fitFor } from "../../apps/trade-checker/ui/price-chart-layout";
// Requirement 197.6. The room for a label line is 248 units (from x 112 to the edge at 360), and a line is
// estimated at 7.5 units for each character.
// Hand-worked:
//   "Sell at target ₹104.00" is 22 characters, 22 x 7.5 = 165, within 248: normal.
//   "Profit after costs ₹2,994,000.00 (2.10R)" is 40 characters, 40 x 7.5 = 300. At size 12 it is 300 x 12 / 14 = 257.1,
//   still above 248. At size 10 it is 300 x 10 / 14 = 214.3, within 248: smaller.
//   A line of 36 characters is 270; at size 12 it is 270 x 12 / 14 = 231.4, within 248: small.
//   A line of 50 characters is 375; at size 10 it is 375 x 10 / 14 = 267.9, above 248: squeeze.
describe("price chart label fit", () => {
  it("uses the room of 248 units", () => {
    expect(MAX_LABEL_WIDTH).toBe(248);
  });
  it("keeps a short line at the normal size", () => {
    const text = "Sell at target ₹104.00";
    expect(text).toHaveLength(22);
    expect(estimateWidth(text)).toBe(165);
    expect(fitFor(text)).toBe("normal");
  });
  it("keeps a line of exactly 33 characters (247.5) at the normal size", () => {
    expect(fitFor("x".repeat(33))).toBe("normal");
  });
  it("picks the small size for a line of 36 characters", () => {
    expect(fitFor("x".repeat(36))).toBe("small");
  });
  it("picks the smaller size for the large profit line", () => {
    const text = "Profit after costs ₹2,994,000.00 (2.10R)";
    expect(text).toHaveLength(40);
    expect(estimateWidth(text)).toBe(300);
    expect(fitFor(text)).toBe("smaller");
  });
  it("squeezes a line that is too wide even at the smallest size", () => {
    expect(fitFor("x".repeat(50))).toBe("squeeze");
  });
});
