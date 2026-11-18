import { describe, expect, it } from "vitest";
import type { ProblemConfig } from "skeleton";
import {
  costOfEnergy,
  energyKwh,
  ohmCurrent,
  ohmResistance,
  ohmVoltage,
  parallelResistance,
  powerFromVoltageCurrent,
  powerFromVoltageResistance,
  seriesResistance,
} from "../../apps/physics/src/physics/index";
import { PROBLEMS } from "../../apps/physics/problems/problems";

type Given = (id: string) => number;
type Formula = (g: Given, s: Given) => number;

function givensOf(problem: ProblemConfig): Given {
  return (id) => {
    const found = problem.givens.find((x) => x.id === id);
    if (found === undefined) throw new Error(`no given ${id}`);
    return found.value;
  };
}

// The correct answer of an earlier Step of the same Problem.
function stepsOf(problem: ProblemConfig): Given {
  return (id) => {
    const found = problem.steps.find((x) => x.id === id);
    if (found === undefined) throw new Error(`no step ${id}`);
    return found.answer.value;
  };
}

function close(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= 1e-12 * Math.max(Math.abs(actual), Math.abs(expected));
}

// Correct answer of each Step.
const STEP_FORMULAS: Record<string, Formula> = {
  // ohmResistance(9 V, 1.5 A) = 9 ÷ 1.5 = 6 Ω
  "ohm-1/ohm-1-s1": (g) => ohmResistance(g("ohm-1-g1"), g("ohm-1-g2")),
  // ohmCurrent(12 V, 6 Ω) = 12 ÷ 6 = 2 A
  "ohm-1/ohm-1-s2": (g, s) => ohmCurrent(g("ohm-1-g3"), s("ohm-1-s1")),
  // seriesResistance([4, 8]) = 4 + 8 = 12 Ω
  "series-1/series-1-s1": (g) => seriesResistance([g("series-1-g2"), g("series-1-g3")]),
  // ohmCurrent(12 V, 12 Ω) = 12 ÷ 12 = 1 A
  "series-1/series-1-s2": (g, s) => ohmCurrent(g("series-1-g1"), s("series-1-s1")),
  // ohmVoltage(1 A, 8 Ω) = 1 × 8 = 8 V
  "series-1/series-1-s3": (g, s) => ohmVoltage(s("series-1-s2"), g("series-1-g3")),
  // parallelResistance([6, 12]) = 6 × 12 ÷ (6 + 12) = 72 ÷ 18 = 4 Ω
  "parallel-1/parallel-1-s1": (g) =>
    parallelResistance([g("parallel-1-g2"), g("parallel-1-g3")]),
  // ohmCurrent(12 V, 4 Ω) = 12 ÷ 4 = 3 A
  "parallel-1/parallel-1-s2": (g, s) => ohmCurrent(g("parallel-1-g1"), s("parallel-1-s1")),
  // ohmCurrent(12 V, 12 Ω) = 12 ÷ 12 = 1 A
  "parallel-1/parallel-1-s3": (g) => ohmCurrent(g("parallel-1-g1"), g("parallel-1-g3")),
  // powerFromVoltageCurrent(12 V, 0.5 A) = 12 × 0.5 = 6 W
  "power-1/power-1-s1": (g) => powerFromVoltageCurrent(g("power-1-g1"), g("power-1-g2")),
  // ohmResistance(12 V, 0.5 A) = 12 ÷ 0.5 = 24 Ω
  "power-1/power-1-s2": (g) => ohmResistance(g("power-1-g1"), g("power-1-g2")),
  // powerFromVoltageResistance(6 V, 24 Ω) = 6² ÷ 24 = 36 ÷ 24 = 1.5 W
  "power-1/power-1-s3": (g, s) => powerFromVoltageResistance(g("power-1-g3"), s("power-1-s2")),
  // energyKwh(100 W, 5 h) = 100 × 5 ÷ 1000 = 500 ÷ 1000 = 0.5 kWh
  "energy-1/energy-1-s1": (g) => energyKwh(g("energy-1-g1"), g("energy-1-g2")),
  // Plain multiplication, s1 × g3: 0.5 × 30 = 15 kWh
  "energy-1/energy-1-s2": (g, s) => s("energy-1-s1") * g("energy-1-g3"),
  // costOfEnergy(15 kWh, 8 ₹/kWh) = 15 × 8 = 120 ₹
  "energy-1/energy-1-s3": (g, s) => costOfEnergy(s("energy-1-s2"), g("energy-1-g4")),
};

// Wrong answer of each check: the value the named mistake produces.
const CHECK_FORMULAS: Record<string, Formula> = {
  // Multiplies V by I: 9 × 1.5 = 13.5
  "ohm-1/ohm-1-s1/ohm-1-s1-m1": (g) => g("ohm-1-g1") * g("ohm-1-g2"),
  // Divides I by V: 1.5 ÷ 9 = 0.16666666666666666
  "ohm-1/ohm-1-s1/ohm-1-s1-m2": (g) => g("ohm-1-g2") / g("ohm-1-g1"),
  // Gives the old current back: 1.5
  "ohm-1/ohm-1-s2/ohm-1-s2-m1": (g) => g("ohm-1-g2"),
  // Parallel rule on 4 and 8: 4 × 8 ÷ (4 + 8) = 32 ÷ 12 = 2.6666666666666665
  "series-1/series-1-s1/series-1-s1-m1": (g) =>
    parallelResistance([g("series-1-g2"), g("series-1-g3")]),
  // Divides V by one resistor: 12 ÷ 4 = 3
  "series-1/series-1-s2/series-1-s2-m1": (g) => ohmCurrent(g("series-1-g1"), g("series-1-g2")),
  // Gives the battery voltage: 12
  "series-1/series-1-s3/series-1-s3-m1": (g) => g("series-1-g1"),
  // Splits the battery voltage by 2: 12 ÷ 2 = 6
  "series-1/series-1-s3/series-1-s3-m2": (g) => g("series-1-g1") / 2,
  // Adds the resistances as in series: 6 + 12 = 18
  "parallel-1/parallel-1-s1/parallel-1-s1-m1": (g) =>
    seriesResistance([g("parallel-1-g2"), g("parallel-1-g3")]),
  // Adds 1/R and does not invert: 1 ÷ 6 + 1 ÷ 12 = 2/12 + 1/12 = 3/12 = 0.25
  "parallel-1/parallel-1-s1/parallel-1-s1-m2": (g) =>
    1 / g("parallel-1-g2") + 1 / g("parallel-1-g3"),
  // Divides V by the first resistor: 12 ÷ 6 = 2
  "parallel-1/parallel-1-s2/parallel-1-s2-m1": (g) =>
    ohmCurrent(g("parallel-1-g1"), g("parallel-1-g2")),
  // Gives the total current: 3
  "parallel-1/parallel-1-s3/parallel-1-s3-m1": (_g, s) => s("parallel-1-s2"),
  // Divides V by I: 12 ÷ 0.5 = 24
  "power-1/power-1-s1/power-1-s1-m1": (g) => ohmResistance(g("power-1-g1"), g("power-1-g2")),
  // Multiplies V by I: 12 × 0.5 = 6
  "power-1/power-1-s2/power-1-s2-m1": (g) => powerFromVoltageCurrent(g("power-1-g1"), g("power-1-g2")),
  // Halves the voltage instead of squaring it: 6 ÷ 2 = 3
  "power-1/power-1-s3/power-1-s3-m1": (g) => g("power-1-g3") / 2,
  // Uses the battery voltage: 12² ÷ 24 = 144 ÷ 24 = 6
  "power-1/power-1-s3/power-1-s3-m2": (g, s) =>
    powerFromVoltageResistance(g("power-1-g1"), s("power-1-s2")),
  // Does not divide by 1000: 100 × 5 = 500
  "energy-1/energy-1-s1/energy-1-s1-m1": (g) => g("energy-1-g1") * g("energy-1-g2"),
  // Divides W by h: 100 ÷ 5 = 20
  "energy-1/energy-1-s1/energy-1-s1-m2": (g) => g("energy-1-g1") / g("energy-1-g2"),
  // Adds 30 instead of multiplying: 0.5 + 30 = 30.5
  "energy-1/energy-1-s2/energy-1-s2-m1": (g, s) => s("energy-1-s1") + g("energy-1-g3"),
  // Adds energy and tariff: 15 + 8 = 23
  "energy-1/energy-1-s3/energy-1-s3-m1": (g, s) => s("energy-1-s2") + g("energy-1-g4"),
  // Divides energy by tariff: 15 ÷ 8 = 1.875
  "energy-1/energy-1-s3/energy-1-s3-m2": (g, s) => s("energy-1-s2") / g("energy-1-g4"),
};

describe("problem formulas", () => {
  it("matches every Step answer to its formula", () => {
    let checked = 0;
    for (const p of PROBLEMS) {
      const g = givensOf(p);
      const s = stepsOf(p);
      for (const step of p.steps) {
        const formula = STEP_FORMULAS[`${p.id}/${step.id}`];
        expect(formula, `no formula for ${p.id}/${step.id}`).toBeDefined();
        expect(close(step.answer.value, (formula as Formula)(g, s))).toBe(true);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("matches every wrong answer to the formula of its named mistake", () => {
    let checked = 0;
    for (const p of PROBLEMS) {
      const g = givensOf(p);
      const s = stepsOf(p);
      for (const step of p.steps) {
        for (const m of step.misconceptions) {
          const formula = CHECK_FORMULAS[`${p.id}/${step.id}/${m.id}`];
          expect(formula, `no formula for ${p.id}/${step.id}/${m.id}`).toBeDefined();
          expect(close(m.wrongAnswer, (formula as Formula)(g, s))).toBe(true);
          checked += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("has no table entry without a Step or check", () => {
    const stepKeys = PROBLEMS.flatMap((p) => p.steps.map((s) => `${p.id}/${s.id}`));
    const checkKeys = PROBLEMS.flatMap((p) =>
      p.steps.flatMap((s) => s.misconceptions.map((m) => `${p.id}/${s.id}/${m.id}`)),
    );
    expect(Object.keys(STEP_FORMULAS).sort()).toEqual([...stepKeys].sort());
    expect(Object.keys(CHECK_FORMULAS).sort()).toEqual([...checkKeys].sort());
  });
});
