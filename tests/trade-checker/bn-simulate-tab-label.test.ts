import { describe, expect, it } from "vitest";
import { readTextFile } from "../helpers/css";

// Requirement 81 criterion 3: the Bengali Simulate tab label is shorter, the panel title is not.
const bn = JSON.parse(readTextFile("../../apps/trade-checker/i18n/bn.json", import.meta.url)) as Record<
  string,
  { text: string; review?: string }
>;

describe("Bengali Simulate tab label (Requirement 81)", () => {
  // Hand-worked: the tab reads "টানা লোকসান" (2 words). The panel title is that plus "এর সিমুলেশন",
  // so it is longer and unchanged.
  it("shortens the tab text and keeps the needs-review flag", () => {
    expect(bn["trade.tabs.simulate"].text).toBe("টানা লোকসান");
    expect(bn["trade.tabs.simulate"].review).toBe("needs-review");
  });

  it("leaves the panel title as it was", () => {
    expect(bn["trade.app.section.simulator"].text).toBe("টানা লোকসানের সিমুলেশন");
    expect(bn["trade.app.section.simulator"].review).toBe("needs-review");
  });
});
