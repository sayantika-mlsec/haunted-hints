import { describe, expect, it } from "vitest";
import { COST_KEYS } from "../../apps/trade-checker/src/keys";
import { RULE_ERROR_CODES, ruleKey } from "../../apps/trade-checker/src/rule-errors";
import { TRADE_UI_KEYS } from "../../apps/trade-checker/src/trade-keys";

describe("TRADE_UI_KEYS", () => {
  it("holds the 16 trade.rule keys", () => {
    const rule = TRADE_UI_KEYS.filter((k) => k.startsWith("trade.rule."));
    expect(rule.length).toBe(16);
    for (const code of RULE_ERROR_CODES) expect(TRADE_UI_KEYS).toContain(ruleKey(code));
  });

  it("starts every key with trade. and none with the reserved prefixes", () => {
    expect(TRADE_UI_KEYS.length).toBeGreaterThan(0);
    for (const key of TRADE_UI_KEYS) {
      expect(key.startsWith("trade.")).toBe(true);
      expect(key.startsWith("engine.")).toBe(false);
      expect(key.startsWith("ui.")).toBe(false);
    }
  });

  it("holds no duplicate", () => {
    expect(new Set(TRADE_UI_KEYS).size).toBe(TRADE_UI_KEYS.length);
  });

  it("shares no key with COST_KEYS", () => {
    const cost = new Set(COST_KEYS);
    expect(TRADE_UI_KEYS.filter((k) => cost.has(k))).toEqual([]);
  });

  it("holds no key under trade.run., which is for run-time entries", () => {
    expect(TRADE_UI_KEYS.filter((k) => k.startsWith("trade.run."))).toEqual([]);
  });

  it("leaves COST_KEYS at 27 keys", () => {
    expect(COST_KEYS.length).toBe(27);
  });
});
