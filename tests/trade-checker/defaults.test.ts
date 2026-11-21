import { describe, expect, it } from "vitest";
import {
  DEFAULT_RISK_PERCENT,
  DEFAULT_THRESHOLDS,
  STARTING_EXAMPLE,
  STARTING_SHARES_OVERRIDE,
} from "../../apps/trade-checker/src/defaults";
import { WARNING_IDS } from "../../apps/trade-checker/src/trade-types";

describe("Defaults_Module", () => {
  it("sets the risk per trade to 1 percent (Requirement 3.1)", () => {
    expect(DEFAULT_RISK_PERCENT).toBe(1);
  });

  it("sets the five thresholds to 2, 20, 2, 50 and 25 (Requirement 7.1)", () => {
    expect(DEFAULT_THRESHOLDS).toEqual({
      "risk-of-account": 2,
      "cost-of-target-profit": 20,
      "reward-multiple": 2,
      "size-of-account": 50,
      "cost-of-risk": 25,
    });
    expect(WARNING_IDS.map((id) => DEFAULT_THRESHOLDS[id])).toEqual([2, 20, 2, 50, 25]);
  });

  it("holds the Starting_Example and the shares override (Requirement 15.1)", () => {
    expect(STARTING_EXAMPLE).toEqual({
      profile: "india-stock-delivery",
      account: 2000,
      buyPrice: 100,
      stop: 96,
      target: 104,
    });
    expect(STARTING_SHARES_OVERRIDE).toBe(12);
  });

  it("keeps the shares override apart from the example position", () => {
    expect(Object.keys(STARTING_EXAMPLE)).not.toContain("sharesOverride");
  });
});
