import { describe, expect, it } from "vitest";
import type { CostError } from "../../apps/trade-checker/src/errors";
import { fromCostErrors, RULE_ERROR_CODES, ruleKey } from "../../apps/trade-checker/src/rule-errors";

describe("RULE_ERROR_CODES", () => {
  it("holds 16 distinct codes", () => {
    expect(RULE_ERROR_CODES.length).toBe(16);
    expect(new Set(RULE_ERROR_CODES).size).toBe(16);
  });

  it("holds the codes named in the requirements", () => {
    const named = [
      "market-unknown",
      "account-invalid",
      "buy-price-invalid",
      "stop-invalid",
      "target-invalid",
      "stop-not-below-buy",
      "target-not-above-buy",
      "settings-invalid",
      "setting-invalid",
      "risk-percent-invalid",
      "threshold-invalid",
      "shares-override-invalid",
      "shares-override-exceeds-account",
      "win-rate-invalid",
      "value-not-finite",
      "value-too-large",
    ];
    expect([...RULE_ERROR_CODES].sort()).toEqual([...named].sort());
  });
});

describe("ruleKey", () => {
  it("prefixes the code with trade.rule.", () => {
    expect(ruleKey("account-invalid")).toBe("trade.rule.account-invalid");
    expect(ruleKey("value-too-large")).toBe("trade.rule.value-too-large");
  });

  it("gives a distinct key for every code", () => {
    expect(new Set(RULE_ERROR_CODES.map(ruleKey)).size).toBe(16);
  });
});

describe("fromCostErrors", () => {
  const sellError: CostError = { code: "value-not-finite", path: "$.sellPrice" };
  const buyError: CostError = { code: "value-not-finite", path: "$.buyPrice" };

  it("maps the sell price path to $.stop for the stop exit", () => {
    expect(fromCostErrors([sellError], "stop")).toEqual([{ code: "value-not-finite", path: "$.stop" }]);
  });

  it("maps the sell price path to $.target for the target exit", () => {
    expect(fromCostErrors([sellError], "target")).toEqual([{ code: "value-not-finite", path: "$.target" }]);
  });

  it("keeps the buy price path unchanged", () => {
    expect(fromCostErrors([buyError], "stop")).toEqual([{ code: "value-not-finite", path: "$.buyPrice" }]);
    expect(fromCostErrors([buyError], "target")).toEqual([{ code: "value-not-finite", path: "$.buyPrice" }]);
  });

  it("gives the code value-not-finite for every mapped error, whatever the cost code", () => {
    const input: CostError[] = [
      { code: "sell-price-invalid", path: "$.sellPrice" },
      { code: "buy-price-invalid", path: "$.buyPrice" },
      { code: "shares-invalid", path: "$.shares" },
      sellError,
    ];
    const mapped = fromCostErrors(input, "target");
    expect(mapped.length).toBe(input.length);
    for (const e of mapped) expect(e.code).toBe("value-not-finite");
    expect(mapped.map((e) => e.path)).toEqual(["$.target", "$.buyPrice", "$.shares", "$.target"]);
  });

  it("returns an empty list for no errors and does not change its input", () => {
    expect(fromCostErrors([], "stop")).toEqual([]);
    const frozen = Object.freeze([Object.freeze({ ...sellError })]);
    expect(fromCostErrors(frozen, "stop")).toEqual([{ code: "value-not-finite", path: "$.stop" }]);
  });
});
