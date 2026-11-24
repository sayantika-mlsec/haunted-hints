import { describe, expect, it } from "vitest";
import { SEED_MODULUS, WIN_SCALE } from "../../apps/trade-checker/src/simulator/constants";
import { isWin, nextState, seedToState } from "../../apps/trade-checker/src/simulator/generator";

describe("simulator generator", () => {
  it("maps Seed 0 to state 1 and the first step to 270369", () => {
    // Hand working: state 1.
    // 1 ^ (1 << 13) = 1 ^ 8192 = 8193.
    // 8193 ^ (8193 >>> 17) = 8193 ^ 0 = 8193.
    // 8193 ^ (8193 << 5) = 8193 ^ 262176 = 270369.
    expect(seedToState(0)).toBe(1);
    expect(nextState(1)).toBe(270369);
  });

  it("maps the largest Seed below the modulus to the largest state", () => {
    expect(seedToState(SEED_MODULUS - 1)).toBe(SEED_MODULUS);
    expect(seedToState(SEED_MODULUS)).toBe(1);
  });

  it("never reaches 0 in 100000 steps", () => {
    let s = seedToState(0);
    for (let i = 0; i < 100000; i++) {
      s = nextState(s);
      expect(s).toBeGreaterThan(0);
      expect(s).toBeLessThanOrEqual(SEED_MODULUS);
    }
  });

  it("gives the same first 1000 values for the same Seed", () => {
    const run = (seed: number): number[] => {
      const out: number[] = [];
      let s = seedToState(seed);
      for (let i = 0; i < 1000; i++) {
        s = nextState(s);
        out.push(s);
      }
      return out;
    };
    expect(run(12345)).toEqual(run(12345));
  });

  it("never wins at 0 and always wins at 10000 over 100000 draws", () => {
    let s = seedToState(7);
    for (let i = 0; i < 100000; i++) {
      s = nextState(s);
      expect(isWin(s, 0)).toBe(false);
      expect(isWin(s, WIN_SCALE)).toBe(true);
    }
  });

  it("has a modulo bias far below 1 in 1000000, counted in closed form", () => {
    // States are 1 to 4294967295, and 4294967295 = 429496 * 10000 + 7295.
    // Residue 0 has 429496 states.
    // Residues 1 to 7295 have 429497 states each.
    // Residues 7296 to 9999 have 429496 states each.
    // Sum: 429496 + 7295 * 429497 + 2704 * 429496 = 4294967295.
    const base = 429496;
    const split = 7295;
    const countBelow = (w: number): number => {
      if (w === 0) return 0;
      const upTo = w - 1; // residues 0 .. w-1
      const extra = upTo < split ? upTo : split; // residues 1 .. min(upTo, 7295) have one more
      return w * base + extra;
    };
    expect(countBelow(WIN_SCALE)).toBe(SEED_MODULUS);

    // Bias for W = |count / 4294967295 - W / 10000|
    //        = |count * 10000 - W * 4294967295| / (4294967295 * 10000).
    // Largest at W = 7296: 31336101110000 - 31336081384320 = 19725680,
    // so the bias is 19725680 / 42949672950000, about 4.59e-7.
    let worst = 0;
    for (let w = 0; w <= WIN_SCALE; w++) {
      const diff = Math.abs(countBelow(w) * WIN_SCALE - w * SEED_MODULUS);
      if (diff > worst) worst = diff;
    }
    expect(worst).toBe(19725680);
    // Bias below 1 in 2000000 (5e-7): worst * 2000000 < 4294967295 * 10000.
    expect(worst * 2000000).toBeLessThan(SEED_MODULUS * WIN_SCALE);
  });
});
