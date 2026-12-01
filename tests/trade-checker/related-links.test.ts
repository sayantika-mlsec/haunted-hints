import { describe, expect, it } from "vitest";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import { RELATED_LINK_RATE_IDS } from "../../apps/trade-checker/fees/related-links";
describe("related-page rate ids", () => {
  it("holds exactly the three related-page rates", () => {
    expect([...RELATED_LINK_RATE_IDS].sort()).toEqual(
      [
        "india-etf-delivery.buy.stamp-duty",
        "us-stock-etf.sell.finra-taf-min",
        "us-stock-etf.sell.sec-fee-min",
      ].sort(),
    );
  });
  it("names only rates that exist in RATE_ENTRIES", () => {
    const ids = RATE_ENTRIES.map((entry) => entry.id as string);
    for (const id of RELATED_LINK_RATE_IDS) {
      expect(ids).toContain(id);
    }
  });
});
