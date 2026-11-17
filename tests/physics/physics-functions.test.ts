import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  costOfEnergy,
  energyKwh,
  ohmCurrent,
  ohmResistance,
  ohmVoltage,
  parallelResistance,
  powerFromCurrentResistance,
  powerFromVoltageCurrent,
  powerFromVoltageResistance,
  seriesResistance,
} from "../../apps/physics/src/physics/index";
import { GRID, lists, permutations } from "../fixtures/physics";

describe("hand-worked examples", () => {
  it("ohmCurrent: 12 V across 4 Ω -> 12 ÷ 4 = 3 A", () => {
    expect(ohmCurrent(12, 4)).toBe(3);
  });
  it("ohmVoltage: 2 A through 5 Ω -> 2 × 5 = 10 V", () => {
    expect(ohmVoltage(2, 5)).toBe(10);
  });
  it("ohmResistance: 20 V, 4 A -> 20 ÷ 4 = 5 Ω", () => {
    expect(ohmResistance(20, 4)).toBe(5);
  });
  it("seriesResistance: 6 Ω and 3 Ω -> 6 + 3 = 9 Ω", () => {
    expect(seriesResistance([6, 3])).toBe(9);
  });
  it("parallelResistance: 6 Ω and 3 Ω -> 1/(1/6 + 1/3) = 6×3÷(6+3) = 18÷9 = 2 Ω", () => {
    expect(parallelResistance([6, 3])).toBeCloseTo(2, 12);
  });
  it("powerFromVoltageCurrent: 10 V, 2 A -> 10 × 2 = 20 W", () => {
    expect(powerFromVoltageCurrent(10, 2)).toBe(20);
  });
  it("powerFromCurrentResistance: 3 A, 4 Ω -> 3² × 4 = 9 × 4 = 36 W", () => {
    expect(powerFromCurrentResistance(3, 4)).toBe(36);
  });
  it("powerFromVoltageResistance: 12 V, 6 Ω -> 12² ÷ 6 = 144 ÷ 6 = 24 W", () => {
    expect(powerFromVoltageResistance(12, 6)).toBe(24);
  });
  it("energyKwh: 500 W for 4 h -> 500 × 4 ÷ 1000 = 2 kWh", () => {
    expect(energyKwh(500, 4)).toBe(2);
  });
  it("costOfEnergy: 2 kWh at 6 per kWh -> 2 × 6 = 12", () => {
    expect(costOfEnergy(2, 6)).toBe(12);
  });
});

describe("series and parallel bounds", () => {
  // Hand-worked: list [6, 3]. Series = 9 >= max 6. Parallel = 18 ÷ 9 = 2 <= min 3.
  // Count: 8 + 64 + 512 = 584 lists of length 1 to 3.
  it(
    "Feature: physics-app, Property 1: Series is at least the largest, parallel is at most the smallest",
    { timeout: 120_000 },
    () => {
      // Validates: Requirements 3.2, 3.7
      const tol = 1e-12;
      let checked = 0;
      for (const list of lists(1, 3, GRID)) {
        const max = Math.max(...list);
        const min = Math.min(...list);
        expect(seriesResistance(list)).toBeGreaterThanOrEqual(max * (1 - tol));
        expect(parallelResistance(list)).toBeLessThanOrEqual(min * (1 + tol));
        checked += 1;
      }
      expect(checked).toBe(584);
    },
  );

  // Hand-worked: list [6, 3]. Parallel = 18 ÷ 9 = 2 Ω, series = 6 + 3 = 9 Ω, and 2 <= 9.
  // A one-item list gives parallel = series, so the bound allows a relative tolerance of 1e-12.
  it(
    "Feature: physics-app, Property 2: Parallel is at most series",
    { timeout: 120_000 },
    () => {
      // Validates: Requirements 3.2, 3.7
      const tol = 1e-12;
      let checked = 0;
      for (const list of lists(1, 3, GRID)) {
        const series = seriesResistance(list);
        expect(parallelResistance(list)).toBeLessThanOrEqual(series * (1 + tol));
        checked += 1;
      }
      expect(checked).toBeGreaterThan(0);
      expect(checked).toBe(584);
    },
  );
});

describe("Ohm round trip", () => {
  // Hand-worked: v = 6, r = 3. Current = 6 ÷ 3 = 2, voltage = 2 × 3 = 6, which equals v.
  // Count: 8 voltages × 8 resistances = 64 pairs.
  it(
    "Feature: physics-app, Property 3: Ohm round trip",
    { timeout: 120_000 },
    () => {
      // Validates: Requirements 3.2, 3.7
      const tol = 1e-12;
      let checked = 0;
      for (const v of GRID) {
        for (const r of GRID) {
          const back = ohmVoltage(ohmCurrent(v, r), r);
          expect(Math.abs(back - v) / Math.abs(v)).toBeLessThanOrEqual(tol);
          checked += 1;
        }
      }
      expect(checked).toBeGreaterThan(0);
      expect(checked).toBe(64);
    },
  );
});

describe("Power formulas", () => {
  // Hand-worked: v = 6, r = 3. Current = 6 ÷ 3 = 2.
  // V × I = 6 × 2 = 12, I²R = 2² × 3 = 4 × 3 = 12, V²/R = 36 ÷ 3 = 12. All three equal 12 W.
  // Count: 8 voltages × 8 resistances = 64 pairs.
  it(
    "Feature: physics-app, Property 4: The three power formulas agree",
    { timeout: 120_000 },
    () => {
      // Validates: Requirements 3.2, 3.7
      const tol = 1e-12;
      let checked = 0;
      for (const v of GRID) {
        for (const r of GRID) {
          const i = ohmCurrent(v, r);
          const vi = powerFromVoltageCurrent(v, i);
          const ir = powerFromCurrentResistance(i, r);
          const vr = powerFromVoltageResistance(v, r);
          expect(Math.abs(vi - vr) / Math.abs(vr)).toBeLessThanOrEqual(tol);
          expect(Math.abs(ir - vr) / Math.abs(vr)).toBeLessThanOrEqual(tol);
          checked += 1;
        }
      }
      expect(checked).toBeGreaterThan(0);
      expect(checked).toBe(64);
    },
  );
});

describe("Cost of energy", () => {
  // Hand-worked: 100 W for 2 h at a tariff of 4.
  // Energy = 100 × 2 ÷ 1000 = 0.2 kWh. Cost = 0.2 × 4 = 0.8, which equals 100 × 2 × 4 ÷ 1000.
  // Count: 8 × 8 × 8 = 512 triples, plus 3 × 64 = 192 cases with one factor zero.
  it(
    "Feature: physics-app, Property 5: Cost equals the product and is zero when a factor is zero",
    { timeout: 120_000 },
    () => {
      // Validates: Requirements 3.2, 3.7
      const tol = 1e-12;
      let checked = 0;
      for (const p of GRID) {
        for (const h of GRID) {
          for (const tariff of GRID) {
            const expected = (p * h * tariff) / 1000;
            const cost = costOfEnergy(energyKwh(p, h), tariff);
            expect(Math.abs(cost - expected) / expected).toBeLessThanOrEqual(tol);
            checked += 1;
          }
        }
      }
      expect(checked).toBe(512);

      let zeroChecked = 0;
      for (const a of GRID) {
        for (const b of GRID) {
          expect(costOfEnergy(energyKwh(0, a), b)).toBe(0);
          expect(costOfEnergy(energyKwh(a, 0), b)).toBe(0);
          expect(costOfEnergy(energyKwh(a, b), 0)).toBe(0);
          zeroChecked += 3;
        }
      }
      expect(zeroChecked).toBeGreaterThan(0);
      expect(zeroChecked).toBe(192);
    },
  );
});

describe("Equal pair and order", () => {
  // Hand-worked: 6 Ω and 6 Ω in parallel: 6 × 6 ÷ (6 + 6) = 36 ÷ 12 = 3 = 6 ÷ 2.
  // Order: [6, 3] and [3, 6] both give series 6 + 3 = 9 and parallel 18 ÷ 9 = 2.
  // Count: 8 equal pairs. Permutations: 8 × 1 + 64 × 2 + 512 × 6 = 8 + 128 + 3,072 = 3,208.
  it(
    "Feature: physics-app, Property 6: Equal pair is half, and order does not matter",
    { timeout: 120_000 },
    () => {
      // Validates: Requirements 3.7
      const tol = 1e-12;
      let pairChecked = 0;
      for (const r of GRID) {
        const half = r / 2;
        expect(Math.abs(parallelResistance([r, r]) - half) / half).toBeLessThanOrEqual(tol);
        pairChecked += 1;
      }
      expect(pairChecked).toBeGreaterThan(0);
      expect(pairChecked).toBe(8);

      let checked = 0;
      for (const list of lists(1, 3, GRID)) {
        const series = seriesResistance(list);
        const parallel = parallelResistance(list);
        for (const order of permutations(list)) {
          expect(Math.abs(seriesResistance(order) - series) / series).toBeLessThanOrEqual(tol);
          expect(Math.abs(parallelResistance(order) - parallel) / parallel).toBeLessThanOrEqual(tol);
          checked += 1;
        }
      }
      expect(checked).toBeGreaterThan(0);
      expect(checked).toBe(3208);
    },
  );
});

describe("RangeError cases", () => {
  const bad = [NaN, Infinity, -Infinity];
  const twoArg: [string, (a: number, b: number) => number][] = [
    ["ohmCurrent", ohmCurrent],
    ["ohmVoltage", ohmVoltage],
    ["ohmResistance", ohmResistance],
    ["powerFromVoltageCurrent", powerFromVoltageCurrent],
    ["powerFromCurrentResistance", powerFromCurrentResistance],
    ["powerFromVoltageResistance", powerFromVoltageResistance],
    ["energyKwh", energyKwh],
    ["costOfEnergy", costOfEnergy],
  ];

  for (const [name, fn] of twoArg) {
    it(`${name} rejects non-finite arguments`, () => {
      for (const x of bad) {
        expect(() => fn(x, 2)).toThrow(RangeError);
        expect(() => fn(2, x)).toThrow(RangeError);
        expect(() => fn(x, 2)).toThrow(name);
      }
    });
  }

  const positiveSecond: [string, (a: number, b: number) => number][] = [
    ["ohmCurrent", ohmCurrent],
    ["ohmVoltage", ohmVoltage],
    ["powerFromCurrentResistance", powerFromCurrentResistance],
    ["powerFromVoltageResistance", powerFromVoltageResistance],
  ];
  for (const [name, fn] of positiveSecond) {
    it(`${name} rejects resistance <= 0`, () => {
      expect(() => fn(2, 0)).toThrow(RangeError);
      expect(() => fn(2, -1)).toThrow(name);
      expect(() => fn(2, 0)).toThrow("resistance");
    });
  }

  it("ohmResistance rejects zero current", () => {
    expect(() => ohmResistance(5, 0)).toThrow(RangeError);
    expect(() => ohmResistance(5, 0)).toThrow("ohmResistance");
    expect(() => ohmResistance(5, 0)).toThrow("current");
  });

  const lists: [string, (r: number[]) => number][] = [
    ["seriesResistance", seriesResistance],
    ["parallelResistance", parallelResistance],
  ];
  for (const [name, fn] of lists) {
    it(`${name} rejects empty, non-finite and non-positive items`, () => {
      expect(() => fn([])).toThrow(RangeError);
      expect(() => fn([])).toThrow(name);
      for (const x of [NaN, Infinity, 0, -2]) {
        expect(() => fn([4, x])).toThrow(RangeError);
        expect(() => fn([4, x])).toThrow(name);
      }
    });
  }
});

describe("physics source text", () => {
  const dir = fileURLToPath(new URL("../../apps/physics/src/physics/", import.meta.url)).replace(/\\/g, "/");
  const files = readdirSync(dir).filter((f) => f.endsWith(".ts"));

  it("has the expected files", () => {
    expect(files.sort()).toEqual(
      ["energy.ts", "guards.ts", "index.ts", "ohm.ts", "power.ts", "resistance.ts"],
    );
  });

  for (const file of files) {
    it(`${file} has no rounding and no skeleton, react or react-dom import`, () => {
      const text = readFileSync(`${dir}${file}`, "utf8");
      for (const banned of ["toFixed", "Math.round", "Math.floor", "Math.ceil"]) {
        expect(text.includes(banned)).toBe(false);
      }
      const specifiers = [...text.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1] ?? "");
      for (const s of specifiers) {
        expect(/^(skeleton|react|react-dom)(\/|$)/.test(s)).toBe(false);
      }
    });
  }
});
