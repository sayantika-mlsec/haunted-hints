import { describe, expect, it } from "vitest";
import type { Profile } from "../../apps/trade-checker/fees/types";
import { ASSUMPTIONS } from "../../apps/trade-checker/src/assumptions";
import { ASSUMPTION_APPLIES, CURRENCY_KEY, CURRENCY_SYMBOL } from "../../apps/trade-checker/src/currency";
import { TRADE_UI_KEYS } from "../../apps/trade-checker/src/trade-keys";

const PROFILES: Profile[] = ["india-stock-delivery", "india-etf-delivery", "us-stock-etf"];

describe("currency", () => {
  it("maps each Profile to its symbol", () => {
    expect(CURRENCY_SYMBOL["india-stock-delivery"]).toBe("\u20B9");
    expect(CURRENCY_SYMBOL["india-etf-delivery"]).toBe("\u20B9");
    expect(CURRENCY_SYMBOL["us-stock-etf"]).toBe("$");
  });

  it("maps each Profile to its key, and the keys are in TRADE_UI_KEYS", () => {
    expect(CURRENCY_KEY["india-stock-delivery"]).toBe("trade.currency.inr");
    expect(CURRENCY_KEY["india-etf-delivery"]).toBe("trade.currency.inr");
    expect(CURRENCY_KEY["us-stock-etf"]).toBe("trade.currency.usd");
    for (const p of PROFILES) expect(TRADE_UI_KEYS).toContain(CURRENCY_KEY[p]);
  });
});

describe("ASSUMPTION_APPLIES", () => {
  it("returns only keys that exist in ASSUMPTIONS", () => {
    const all = new Set(ASSUMPTIONS.map((a) => a.key));
    for (const p of PROFILES) {
      for (const key of ASSUMPTION_APPLIES(p)) expect(all.has(key)).toBe(true);
    }
  });

  it("holds the rate items of the Profile plus its rule items", () => {
    for (const p of PROFILES) {
      const rates = ASSUMPTIONS.filter((a) => a.kind === "rate" && a.id.startsWith(p + ".")).map((a) => a.key);
      const ruleItems = ASSUMPTIONS.filter((a) => a.kind === "rule");
      const rules = ruleItems.map((a) => a.id);
      const expectedRules: string[] =
        p === "us-stock-etf"
          ? ["us-sec-fee-rounding", "us-finra-fee-rounding"]
          : p === "india-etf-delivery"
            ? ["india-etf-dp-no-discount"]
            : [];
      for (const id of expectedRules) expect(rules).toContain(id);
      const got = ASSUMPTION_APPLIES(p);
      expect(got.length).toBe(rates.length + expectedRules.length);
      for (const key of rates) expect(got).toContain(key);
      for (const id of expectedRules) {
        const item = ruleItems.find((a) => a.id === id);
        expect(item).toBeDefined();
        expect(got).toContain(item!.key);
      }
      for (const item of ruleItems) {
        if (!expectedRules.includes(item.id)) expect(got).not.toContain(item.key);
      }
    }
  });

  it("gives every ASSUMPTIONS item to at least one Profile", () => {
    const used = new Set(PROFILES.flatMap((p) => ASSUMPTION_APPLIES(p)));
    for (const a of ASSUMPTIONS) expect(used.has(a.key)).toBe(true);
  });
});
