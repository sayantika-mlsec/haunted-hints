import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DEMO_BUDGET, assertMisconceptionsMatch, withinTolerance } from "skeleton";
import { ASSUMPTION_KEYS } from "../../apps/physics/problems/keys";
import { PROBLEMS } from "../../apps/physics/problems/problems";

const EXPECTED_TYPES: Record<string, string> = {
  "ohm-1": "ohm",
  "series-1": "series",
  "parallel-1": "parallel",
  "power-1": "power",
  "energy-1": "energy",
};

const PROBLEM_SOURCE = readFileSync(
  fileURLToPath(new URL("../../apps/physics/problems/problems.ts", import.meta.url)),
  "utf8",
);

const OHM_SIGN = "\u2126";

describe("problem content structure", () => {
  it("lists the five problems in order with their problem types", () => {
    expect(PROBLEMS.map((p) => [p.id, p.problemType])).toEqual([
      ["ohm-1", "ohm"],
      ["series-1", "series"],
      ["parallel-1", "parallel"],
      ["power-1", "power"],
      ["energy-1", "energy"],
    ]);
    for (const p of PROBLEMS) expect(p.problemType).toBe(EXPECTED_TYPES[p.id]);
  });

  it("gives every problem and step its required fields", () => {
    expect(PROBLEMS.length).toBeGreaterThan(0);
    for (const p of PROBLEMS) {
      expect(p.givens.length).toBeGreaterThan(0);
      for (const g of p.givens) {
        expect(Math.abs(g.value) < Infinity).toBe(true);
        // Only the count of lamps (energy-1-g3) has no unit.
        if (g.id === "energy-1-g3") expect(g.unit).toBeNull();
        else expect(typeof g.unit).toBe("string");
        expect(g.labelKey.startsWith("physics.")).toBe(true);
      }
      expect(p.steps.length).toBeGreaterThan(0);
      for (const s of p.steps) {
        expect(typeof s.answer.value).toBe("number");
        expect(typeof s.answer.unit).toBe("string");
        expect(s.tolerance).toBeDefined();
        for (const key of [s.promptKey, s.hint1Key, s.hint2Key, s.hint3Key, s.solutionKey]) {
          expect(key.startsWith("physics.")).toBe(true);
        }
        expect(new Set([s.hint1Key, s.hint2Key, s.hint3Key, s.solutionKey]).size).toBe(4);
      }
    }
  });

  it("uses DEMO_BUDGET and no literal budget of 5 in the source", () => {
    for (const p of PROBLEMS) expect(p.budget).toBe(DEMO_BUDGET);
    expect(/budget\s*:\s*5\b/.test(PROBLEM_SOURCE)).toBe(false);
  });

  it("has at least one check per step with every wrong answer outside the tolerance", () => {
    for (const p of PROBLEMS) {
      for (const s of p.steps) {
        expect(s.misconceptions.length).toBeGreaterThan(0);
        for (const m of s.misconceptions) {
          expect(withinTolerance(m.wrongAnswer, s.answer.value, s.tolerance)).toBe(false);
          expect(m.nameKey.startsWith("physics.")).toBe(true);
          expect(m.reasonKey.startsWith("physics.")).toBe(true);
        }
        for (const a of s.misconceptions) {
          for (const b of s.misconceptions) {
            if (a === b) continue;
            expect(withinTolerance(a.wrongAnswer, b.wrongAnswer, s.tolerance)).toBe(false);
          }
        }
      }
    }
  });

  it("matches each wrong answer to its own misconception", () => {
    for (const p of PROBLEMS) expect(() => assertMisconceptionsMatch(p)).not.toThrow();
  });

  it("never uses the Ohm sign U+2126", () => {
    expect(PROBLEM_SOURCE.includes(OHM_SIGN)).toBe(false);
    for (const p of PROBLEMS) {
      const units = [
        ...p.givens.map((g) => g.unit),
        ...p.steps.map((s) => s.answer.unit),
      ];
      for (const u of units) expect((u ?? "").includes(OHM_SIGN)).toBe(false);
    }
  });

  it("follows the id patterns", () => {
    const seen: string[] = [];
    for (const p of PROBLEMS) {
      p.givens.forEach((g, i) => expect(g.id).toBe(`${p.id}-g${i + 1}`));
      p.steps.forEach((s, i) => {
        expect(s.id).toBe(`${p.id}-s${i + 1}`);
        s.misconceptions.forEach((m, j) => expect(m.id).toBe(`${s.id}-m${j + 1}`));
      });
      seen.push(p.id, ...p.givens.map((g) => g.id), ...p.steps.map((s) => s.id));
      for (const s of p.steps) seen.push(...s.misconceptions.map((m) => m.id));
    }
    expect(new Set(seen).size).toBe(seen.length);
  });

  it("lists both shared assumption keys on the four circuit problems", () => {
    for (const p of PROBLEMS.filter((x) => x.id !== "energy-1")) {
      expect(p.assumptionKeys).toContain(ASSUMPTION_KEYS.idealBattery);
      expect(p.assumptionKeys).toContain(ASSUMPTION_KEYS.constantResistance);
      expect(p.assumptionKeys).toEqual([
        "physics.assumption.ideal-battery",
        "physics.assumption.constant-resistance",
      ]);
    }
  });

  it("lists only its own assumption key on energy-1", () => {
    const energy = PROBLEMS.find((x) => x.id === "energy-1");
    expect(energy?.assumptionKeys).toEqual(["physics.assumption.energy-1.1"]);
    expect(energy?.assumptionKeys).not.toContain(ASSUMPTION_KEYS.idealBattery);
    expect(energy?.assumptionKeys).not.toContain(ASSUMPTION_KEYS.constantResistance);
  });
  it("gives energy-1 the exact energy, cost and tariff unit strings", () => {
    const energy = PROBLEMS.find((x) => x.id === "energy-1");
    expect(energy?.steps[0]?.answer.unit).toBe("kWh");
    expect(energy?.steps[1]?.answer.unit).toBe("kWh");
    expect(energy?.steps[2]?.answer.unit).toBe("\u20B9");
    expect(energy?.givens[3]?.unit).toBe("\u20B9/kWh");
    expect(energy?.givens[2]?.unit).toBeNull();
  });
  it("gives every step an absolute tolerance of 0.01", () => {
    for (const p of PROBLEMS) {
      for (const s of p.steps) expect(s.tolerance).toEqual({ kind: "absolute", value: 0.01 });
    }
  });

  it("holds the given values, units and step answers of the content", () => {
    const summary = PROBLEMS.map((p) => ({
      id: p.id,
      givens: p.givens.map((g) => [g.id, g.value, g.unit]),
      steps: p.steps.map((s) => [
        s.id,
        s.answer.value,
        s.answer.unit,
        s.misconceptions.map((m) => [m.id, m.wrongAnswer]),
      ]),
    }));
    expect(summary).toEqual([
      {
        id: "ohm-1",
        givens: [["ohm-1-g1", 9, "V"], ["ohm-1-g2", 1.5, "A"], ["ohm-1-g3", 12, "V"]],
        steps: [
          ["ohm-1-s1", 6, "\u03A9", [["ohm-1-s1-m1", 13.5], ["ohm-1-s1-m2", 0.16666666666666666]]],
          ["ohm-1-s2", 2, "A", [["ohm-1-s2-m1", 1.5]]],
        ],
      },
      {
        id: "series-1",
        givens: [["series-1-g1", 12, "V"], ["series-1-g2", 4, "\u03A9"], ["series-1-g3", 8, "\u03A9"]],
        steps: [
          ["series-1-s1", 12, "\u03A9", [["series-1-s1-m1", 2.6666666666666665]]],
          ["series-1-s2", 1, "A", [["series-1-s2-m1", 3]]],
          ["series-1-s3", 8, "V", [["series-1-s3-m1", 12], ["series-1-s3-m2", 6]]],
        ],
      },
      {
        id: "parallel-1",
        givens: [
          ["parallel-1-g1", 12, "V"],
          ["parallel-1-g2", 6, "\u03A9"],
          ["parallel-1-g3", 12, "\u03A9"],
        ],
        steps: [
          ["parallel-1-s1", 4, "\u03A9", [["parallel-1-s1-m1", 18], ["parallel-1-s1-m2", 0.25]]],
          ["parallel-1-s2", 3, "A", [["parallel-1-s2-m1", 2]]],
          ["parallel-1-s3", 1, "A", [["parallel-1-s3-m1", 3]]],
        ],
      },
      {
        id: "power-1",
        givens: [["power-1-g1", 12, "V"], ["power-1-g2", 0.5, "A"], ["power-1-g3", 6, "V"]],
        steps: [
          ["power-1-s1", 6, "W", [["power-1-s1-m1", 24]]],
          ["power-1-s2", 24, "\u03A9", [["power-1-s2-m1", 6]]],
          ["power-1-s3", 1.5, "W", [["power-1-s3-m1", 3], ["power-1-s3-m2", 6]]],
        ],
      },
      {
        id: "energy-1",
        givens: [
          ["energy-1-g1", 100, "W"],
          ["energy-1-g2", 5, "h"],
          ["energy-1-g3", 30, null],
          ["energy-1-g4", 8, "\u20B9/kWh"],
        ],
        steps: [
          ["energy-1-s1", 0.5, "kWh", [["energy-1-s1-m1", 500], ["energy-1-s1-m2", 20]]],
          ["energy-1-s2", 15, "kWh", [["energy-1-s2-m1", 30.5]]],
          ["energy-1-s3", 120, "\u20B9", [["energy-1-s3-m1", 23], ["energy-1-s3-m2", 1.875]]],
        ],
      },
    ]);
  });
});
