import { describe, expect, it } from "vitest";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import { ASSUMPTIONS, RULE_ASSUMPTION_IDS } from "../../apps/trade-checker/src/assumptions";

const NOT_CONFIRMED = RATE_ENTRIES.filter((entry) => entry.status !== "confirmed");

describe("assumptions list", () => {
  it("lists the unconfirmed rate ids in file order, then the rule ids", () => {
    const expected = [...NOT_CONFIRMED.map((entry) => entry.id), ...RULE_ASSUMPTION_IDS];
    expect(ASSUMPTIONS.map((item) => item.id)).toEqual(expected);
  });

  it("holds no confirmed entry", () => {
    const confirmed = RATE_ENTRIES.filter((entry) => entry.status === "confirmed").map((entry) => entry.id);
    for (const item of ASSUMPTIONS) {
      expect(confirmed).not.toContain(item.id);
    }
  });

  it("holds every assumed and partly confirmed entry", () => {
    const ids = ASSUMPTIONS.map((item) => item.id);
    for (const entry of RATE_ENTRIES) {
      if (entry.status === "assumed" || entry.status === "partly-confirmed") {
        expect(ids).toContain(entry.id);
      }
    }
  });

  it("carries the status of each rate item and the kind of each item", () => {
    for (const item of ASSUMPTIONS) {
      if (item.kind === "rate") {
        const entry = RATE_ENTRIES.find((candidate) => candidate.id === item.id);
        expect(entry?.status).toBe(item.status);
      } else {
        expect(RULE_ASSUMPTION_IDS).toContain(item.id);
      }
    }
  });

  it("holds all three rule ids", () => {
    const ids = ASSUMPTIONS.map((item) => item.id);
    expect(RULE_ASSUMPTION_IDS.length).toBe(3);
    for (const id of RULE_ASSUMPTION_IDS) {
      expect(ids).toContain(id);
    }
  });

  it("is not empty", () => {
    expect(ASSUMPTIONS.length).toBeGreaterThan(0);
  });

  it("holds 10 items", () => {
    // 7 unconfirmed rates (1 stamp duty, 1 SEC minimum, 3 FINRA, 2 commission) + 3 rules.
    expect(ASSUMPTIONS.length).toBe(10);
  });

  it("builds each key as trade.assumption.<id>", () => {
    for (const item of ASSUMPTIONS) {
      expect(item.key).toBe("trade.assumption." + item.id);
    }
  });
});
