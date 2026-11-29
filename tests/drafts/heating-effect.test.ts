import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DEMO_BUDGET, assertMisconceptionsMatch, withinTolerance } from "skeleton";
import type { Catalogue, CatalogueEntry } from "skeleton";
import { HEAT_1 } from "../../problem-drafts/heating-effect/problem";

function load(name: string): Catalogue {
  const url = new URL(`../../problem-drafts/heating-effect/${name}`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), "utf8")) as Catalogue;
}
const EN = load("en.json");
const BN = load("bn.json");
const text = (e: CatalogueEntry): string => (typeof e === "string" ? e : e.text);

// Givens, read back from the config.
const given = (id: string): number => {
  const g = HEAT_1.givens.find((x) => x.id === id);
  if (!g) throw new Error(`missing given ${id}`);
  return g.value;
};
const I = given("heat-1-g1"); // 2 A
const R = given("heat-1-g2"); // 20 ohm
const MIN = given("heat-1-g3"); // 5 min

// Hand-worked, recomputed from the formulas.
// t = 5 min x 60 = 300 s
const T = MIN * 60;
// P = I x I x R = 2 x 2 x 20 = 80 W
const P = I * I * R;
// H = P x t = 80 x 300 = 24000 J
const H = P * T;

const step = (i: number) => HEAT_1.steps[i];

describe("heating-effect draft: answers", () => {
  it("step 1: t = 5 x 60 = 300 s", () => {
    expect(T).toBe(300);
    expect(step(0).answer).toEqual({ value: T, unit: "s" });
  });
  it("step 2: P = 2 x 2 x 20 = 80 W", () => {
    expect(P).toBe(80);
    expect(step(1).answer).toEqual({ value: P, unit: "W" });
  });
  it("step 3: H = 80 x 300 = 24000 J", () => {
    expect(H).toBe(24000);
    expect(step(2).answer).toEqual({ value: H, unit: "J" });
  });
  it("states the demo budget and the givens with units", () => {
    expect(HEAT_1.budget).toBe(DEMO_BUDGET);
    expect(HEAT_1.budget).toBe(5);
    expect(HEAT_1.givens.map((g) => g.unit)).toEqual(["A", "\u03A9", "min"]);
  });
  it("uses Greek capital omega, never the Ohm sign", () => {
    const all = JSON.stringify([HEAT_1, EN, BN]);
    expect(all).not.toContain("\u2126");
  });
});

describe("heating-effect draft: wrong answers", () => {
  // Each wrong answer, recomputed from the mistake that produces it.
  const expected: Record<string, number> = {
    "heat-1-s1-m1": MIN, // minutes not converted: 5
    "heat-1-s1-m2": MIN / 60, // divided by 60: 5 / 60 = 0.08333...
    "heat-1-s2-m1": I * R, // current not squared: 2 x 20 = 40
    "heat-1-s2-m2": (I * R) * (I * R), // whole product squared: 40 x 40 = 1600
    "heat-1-s3-m1": P * MIN, // time left in minutes: 80 x 5 = 400
    "heat-1-s3-m2": P / T, // power divided by time: 80 / 300 = 0.2666...
  };
  const checks = HEAT_1.steps.flatMap((s) => s.misconceptions.map((m) => ({ s, m })));

  it("covers every check in the config", () => {
    expect(checks.map((c) => c.m.id).sort()).toEqual(Object.keys(expected).sort());
  });
  for (const { s, m } of checks) {
    it(`${m.id}: wrong answer is recomputed and is outside the tolerance`, () => {
      expect(m.wrongAnswer).toBeCloseTo(expected[m.id], 12);
      expect(withinTolerance(m.wrongAnswer, s.answer.value, s.tolerance)).toBe(false);
    });
  }
  it("each wrong answer shows its named misconception", () => {
    expect(() => assertMisconceptionsMatch(HEAT_1)).not.toThrow();
  });
});

describe("heating-effect draft: hints", () => {
  const stepKeys = HEAT_1.steps.map((s) => ({
    s,
    h1: text(EN[s.hint1Key]),
    h2: text(EN[s.hint2Key]),
    h3: text(EN[s.hint3Key]),
  }));
  it("hint 1 has no numbers", () => {
    for (const k of stepKeys) expect(k.h1).not.toMatch(/\d/);
  });
  it("hint 2 names the formula or law", () => {
    expect(stepKeys[1].h2).toContain("P = I × I × R");
    expect(stepKeys[2].h2).toContain("H = P × t");
  });
  it("hint 3 sets up the numbers", () => {
    expect(stepKeys[0].h3).toContain("5 × 60");
    expect(stepKeys[1].h3).toContain("2 × 2 × 20");
    expect(stepKeys[2].h3).toContain("80 × 300");
  });
  it("no hint gives the final answer", () => {
    for (const k of stepKeys) {
      const answer = String(k.s.answer.value);
      for (const h of [k.h1, k.h2, k.h3]) {
        expect(h.match(/\d+(\.\d+)?/g) ?? []).not.toContain(answer);
      }
    }
  });
});

describe("heating-effect draft: catalogues", () => {
  const used: string[] = [
    ...HEAT_1.assumptionKeys,
    ...HEAT_1.givens.map((g) => g.labelKey),
    ...HEAT_1.steps.flatMap((s) => [
      s.promptKey,
      s.hint1Key,
      s.hint2Key,
      s.hint3Key,
      s.solutionKey,
      ...s.misconceptions.flatMap((m) => [m.nameKey, m.reasonKey]),
    ]),
  ];
  it("English and Bengali have the same keys", () => {
    expect(Object.keys(BN).sort()).toEqual(Object.keys(EN).sort());
  });
  it("every key the config uses exists in both", () => {
    for (const k of used) {
      expect(EN[k], k).toBeDefined();
      expect(BN[k], k).toBeDefined();
    }
    expect(Object.keys(EN).sort()).toEqual([...new Set(used)].sort());
  });
  it("Bengali entries are marked needs-review", () => {
    for (const [k, e] of Object.entries(BN)) {
      expect(typeof e, k).toBe("object");
      expect(typeof e === "object" ? e.review : "", k).toBe("needs-review");
    }
  });
  it("Bengali uses Western digits only and addresses the learner as তুমি", () => {
    for (const e of Object.values(BN)) expect(text(e)).not.toMatch(/[\u09E6-\u09EF]/);
    expect(JSON.stringify(BN)).toContain("তুমি");
    expect(JSON.stringify(BN)).not.toMatch(/আপনি|তুই/);
  });
  it("unit symbols match across languages", () => {
    for (const k of Object.keys(EN)) {
      for (const sym of ["V", "A", "\u03A9", "W", "J"]) {
        const inEn = new RegExp(`\\d ${sym}\\b|\\d ${sym}$`).test(text(EN[k]));
        if (inEn) expect(text(BN[k]), k).toContain(` ${sym}`);
      }
    }
  });
});
