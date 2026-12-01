import { describe, expect, it } from "vitest";
import {
  LEARN_STATIC_KEYS,
  STEP_IDS,
  runKey,
  templateKey,
} from "../../apps/trade-checker/src/learn/keys";
import { fillTemplate, placeholders } from "../../apps/trade-checker/src/learn/templates";

describe("fillTemplate", () => {
  it("fills known names and leaves unknown names in place", () => {
    // {a} -> "1", {b} has no value so it stays, {a} twice is filled twice.
    expect(fillTemplate("{a} and {b} and {a}", { a: "1" })).toBe("1 and {b} and 1");
  });
  it("returns a template without placeholders unchanged", () => {
    expect(fillTemplate("plain", { a: "1" })).toBe("plain");
  });
  it("does not read inherited object names", () => {
    expect(fillTemplate("{constructor}", {})).toBe("{constructor}");
  });
});

describe("placeholders", () => {
  it("returns sorted unique names", () => {
    expect(placeholders("{b} {a} {b} {sell-rate}")).toEqual(["a", "b", "sell-rate"]);
  });
  it("returns an empty list when there is none", () => {
    expect(placeholders("none")).toEqual([]);
  });
});

describe("LEARN_STATIC_KEYS", () => {
  it("starts every key with trade.", () => {
    expect(LEARN_STATIC_KEYS.length).toBeGreaterThan(0);
    for (const key of LEARN_STATIC_KEYS) expect(key.startsWith("trade.")).toBe(true);
  });
  it("uses the template prefix only for template keys", () => {
    const prefix = "trade.learn.template.";
    const under = LEARN_STATIC_KEYS.filter((k) => k.startsWith(prefix));
    expect(under.length).toBeGreaterThan(0);
    for (const key of under) {
      expect(STEP_IDS.some((step) => key.startsWith(templateKey(step, "")))).toBe(true);
    }
    expect(templateKey("shares", "hint3")).toBe("trade.learn.template.shares.hint3");
  });
  it("holds no run key and no duplicate", () => {
    expect(LEARN_STATIC_KEYS.filter((k) => k.startsWith("trade.run."))).toEqual([]);
    expect(new Set(LEARN_STATIC_KEYS).size).toBe(LEARN_STATIC_KEYS.length);
    expect(runKey("break-even", "solution")).toBe("trade.run.break-even.solution");
  });
  it("holds the phase keys", () => {
    for (const name of ["predict", "observe", "explain"]) {
      expect(LEARN_STATIC_KEYS).toContain(`trade.learn.${name}`);
    }
  });
  it("holds the expected number of keys", () => {
    // Hand count:
    //   single keys: start, leave, hidden, unavailable, predict, observe, explain = 7
    //   givens: 5 base + 5 per-step = 10
    //   per-step prompt, hint1, hint2: 4 steps x 3 = 12
    //   misconception names: 8
    //   templates: 4 hint3 + 4 solution + 8 reason = 16
    //   break-even text pieces: hint3-rate, solution-sale-rate, solution-sale-plain, buy-side = 4
    //   total: 7 + 10 + 12 + 8 + 16 + 4 = 57
    const keys = LEARN_STATIC_KEYS;
    expect(keys.filter((k) => k.startsWith("trade.learn.template.")).length).toBe(16);
    expect(keys.filter((k) => k.startsWith("trade.learn.given.")).length).toBe(10);
    expect(keys.filter((k) => k.startsWith("trade.learn.part.")).length).toBe(4);
    expect(keys.length).toBe(57);
    expect(keys).toContain("trade.learn.template.break-even.misc.costed-on-buy-price.reason");
    expect(keys).toContain("trade.learn.shares.hint2");
  });
});
