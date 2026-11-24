import { describe, expect, it } from "vitest";
import { SEED_MODULUS } from "../../apps/trade-checker/src/simulator/constants";
import { seedFor } from "../../apps/trade-checker/src/simulator/seed";

describe("seedFor", () => {
  it("gives the hand-worked Seed for counter 0", () => {
    // Hand working: counter 0.
    // 0 % 3000000 = 0, and 0 * 2654435761 = 0.
    // 2463534242 + 0 = 2463534242.
    // 2463534242 % 4294967295 = 2463534242, because it is below the modulus.
    expect(seedFor(0)).toBe(2463534242);
  });

  it("gives 1001 different Seeds for counters 0 to 1000", () => {
    const seeds = new Set<number>();
    for (let counter = 0; counter <= 1000; counter++) seeds.add(seedFor(counter));
    expect(seeds.size).toBe(1001);
  });

  it("gives whole Seeds from 0 up to 4294967294", () => {
    for (let counter = 0; counter <= 1000; counter++) {
      const seed = seedFor(counter);
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(0);
      expect(seed).toBeLessThanOrEqual(SEED_MODULUS - 1);
    }
  });
});
