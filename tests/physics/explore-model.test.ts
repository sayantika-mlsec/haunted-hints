import { describe, expect, it } from "vitest";
import { makeExploreFixture } from "../fixtures/physics";
import { isPlainJson } from "../../apps/physics/src/explore/plain-json";
import { exploreKeys, readExploreData, validateExploreData } from "../../apps/physics/src/explore/read-data";
import type { LessonId } from "../../apps/physics/src/start-hash";
import { VOLTAGE_FACTOR, computeExplore, expectedOutputIds } from "../../apps/physics/src/explore/compute";
import { selectOutcome } from "../../apps/physics/src/explore/outcome";
import { exploreCircuitModel } from "../../apps/physics/src/explore/circuits";
import { displayNumber } from "skeleton";

import { EXPLORE_L1, EXPLORE_L2 } from "../../apps/physics/problems/explore-data";
import type { ExploreData } from "../../apps/physics/src/explore/types";

const SLOTS: LessonId[] = ["l1", "l2"];
const REAL: Record<LessonId, ExploreData> = { l1: EXPLORE_L1, l2: EXPLORE_L2 };

type Loose = Record<string, any>;

function mutated(slot: LessonId, change: (data: Loose) => void): Loose {
  const data = makeExploreFixture(slot) as unknown as Loose;
  change(data);
  return data;
}

describe("validateExploreData", () => {
  it("accepts the fixture of each slot", () => {
    for (const slot of SLOTS) {
      expect(validateExploreData(makeExploreFixture(slot), slot)).toEqual([]);
    }
  });

  it("reports a function value at its path", () => {
    const data = mutated("l1", (d) => {
      d.options[1].labelKey = () => "x";
    });
    expect(validateExploreData(data, "l1")).toEqual(["$.options[1].labelKey"]);
  });

  it("reports a missing field", () => {
    const data = mutated("l1", (d) => {
      delete d.actionKey;
    });
    expect(validateExploreData(data, "l1")).toEqual(["$.actionKey"]);
  });

  it("reports a wrong id set", () => {
    const data = mutated("l2", (d) => {
      d.quantities[2].id = "l2-q-bulb-3";
    });
    const errors = validateExploreData(data, "l2");
    expect(errors).toContain("$.quantities");
  });

  it("reports a duplicate id", () => {
    const data = mutated("l1", (d) => {
      d.outputs[1].id = "l1-out-voltage";
    });
    const errors = validateExploreData(data, "l1");
    expect(errors).toContain("$.outputs[1].id");
    expect(errors).toContain("$.outputs");
  });

  it("reports a bad option id", () => {
    const data = mutated("l1", (d) => {
      d.options[0].id = "l1-opt-0";
    });
    expect(validateExploreData(data, "l1")).toEqual(["$.options[0].id"]);
  });

  it("reports a wrong option count", () => {
    const l1 = mutated("l1", (d) => {
      d.options.pop();
    });
    const l2 = mutated("l2", (d) => {
      d.options.push({ id: "l2-opt-4", labelKey: "k", expect: { kind: "compare", relation: "same" } });
    });
    expect(validateExploreData(l1, "l1")).toEqual(["$.options"]);
    expect(validateExploreData(l2, "l2")).toEqual(["$.options"]);
  });

  it("reports a wrong expect.kind", () => {
    const data = mutated("l2", (d) => {
      d.options[1].expect = { kind: "ratio", value: 1 };
    });
    expect(validateExploreData(data, "l2")).toEqual(["$.options[1].expect.kind"]);
  });

  it("reports 4 bulbs", () => {
    const data = mutated("l2", (d) => {
      d.circuits.after.bulbs = [0, 1, 2, 3].map(() => ({ quantityId: "l2-q-bulb-1", brightness: "normal" }));
    });
    expect(validateExploreData(data, "l2")).toEqual(["$.circuits.after.bulbs"]);
  });

  it("reports a wrong bulb count for the slot", () => {
    const data = mutated("l1", (d) => {
      d.circuits.after.bulbs.push({ quantityId: "l1-q-resistance", brightness: "normal" });
    });
    expect(validateExploreData(data, "l1")).toEqual(["$.circuits.after.bulbs"]);
  });

  it("reports a wrong ammeter id", () => {
    const l1 = mutated("l1", (d) => {
      d.circuits.before.ammeterOutputId = "l1-out-voltage";
    });
    const l2 = mutated("l2", (d) => {
      d.circuits.after.ammeterOutputId = "l2-out-bulb-current";
    });
    expect(validateExploreData(l1, "l1")).toEqual(["$.circuits.before.ammeterOutputId"]);
    expect(validateExploreData(l2, "l2")).toEqual(["$.circuits.after.ammeterOutputId"]);
  });

  it("reports an unknown bulb quantity and a wrong summary id", () => {
    const data = mutated("l1", (d) => {
      d.circuits.before.bulbs[0].quantityId = "nope";
      d.summaryOutputId = "l1-out-voltage";
    });
    expect(validateExploreData(data, "l1")).toEqual(["$.summaryOutputId", "$.circuits.before.bulbs[0].quantityId"]);
  });

  it("reports a unit with the Ohm sign U+2126 and an empty unit", () => {
    const data = mutated("l1", (d) => {
      d.quantities[1].unit = String.fromCharCode(0x2126);
      d.outputs[0].unit = "";
    });
    expect(validateExploreData(data, "l1")).toEqual(["$.quantities[1].unit", "$.outputs[0].unit"]);
  });

  it("reports the root when the value is not an object", () => {
    expect(validateExploreData(null, "l1")).toEqual(["$"]);
    expect(validateExploreData([], "l2")).toEqual(["$"]);
  });

  it("uses the option id pattern <slot>-opt-<n> with n from 1", () => {
    const pattern = /^l2-opt-[1-9][0-9]*$/;
    for (const id of ["l2-opt-1", "l2-opt-10"]) expect(pattern.test(id)).toBe(true);
    for (const id of ["l2-opt-0", "l2-opt-01", "l1-opt-1", "l2-opt-"]) expect(pattern.test(id)).toBe(false);
    const wrongSlot = mutated("l2", (d) => {
      d.options[0].id = "l1-opt-1";
    });
    expect(validateExploreData(wrongSlot, "l2")).toEqual(["$.options[0].id"]);
  });
});

describe("readExploreData", () => {
  it("returns the same data when valid", () => {
    const data = makeExploreFixture("l1");
    expect(readExploreData(data, "l1")).toBe(data);
  });

  it("throws an Error that lists every failing path", () => {
    const data = mutated("l1", (d) => {
      delete d.actionKey;
      d.options[0].id = "bad";
    });
    expect(() => readExploreData(data, "l1")).toThrowError(/\$\.actionKey.*\$\.options\[0\]\.id/);
  });
});

describe("exploreKeys", () => {
  it("lists the legend, action, option and output keys", () => {
    expect(exploreKeys(makeExploreFixture("l2"))).toEqual([
      "fixture.explore.l2.legend",
      "fixture.explore.l2.action",
      "fixture.explore.l2.option.1",
      "fixture.explore.l2.option.2",
      "fixture.explore.l2.option.3",
      "fixture.explore.l2.output.bulb-voltage",
      "fixture.explore.l2.output.bulb-current",
      "fixture.explore.l2.output.bulb-power",
      "fixture.explore.l2.output.total-current",
    ]);
  });
});

describe("isPlainJson", () => {
  class Box {
    value = 1;
  }

  it("accepts plain values", () => {
    for (const value of [1, "a", true, null, [], {}, [1, { a: [null, "b"] }], { a: { b: 0 } }]) {
      expect(isPlainJson(value)).toBe(true);
    }
  });

  it("accepts a value shared in two places", () => {
    const shared = { a: 1 };
    expect(isPlainJson({ x: shared, y: shared })).toBe(true);
  });

  it("rejects function, undefined, class instance, symbol, bigint and non-finite numbers", () => {
    for (const value of [() => 1, undefined, new Box(), Symbol("s"), BigInt(1), NaN, Infinity, new Date(0)]) {
      expect(isPlainJson(value)).toBe(false);
    }
    expect(isPlainJson({ a: undefined })).toBe(false);
    expect(isPlainJson([1, () => 2])).toBe(false);
    expect(isPlainJson({ a: [new Box()] })).toBe(false);
  });

  it("rejects a cycle", () => {
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(isPlainJson(loop)).toBe(false);
    const list: unknown[] = [];
    list.push(list);
    expect(isPlainJson(list)).toBe(false);
  });
});

describe("computeExplore", () => {
  it("uses a voltage factor of 2", () => {
    expect(VOLTAGE_FACTOR).toBe(2);
  });

  it("lists the output ids of each slot, and none of Lesson 1 has power or the unit W", () => {
    expect(expectedOutputIds("l1")).toEqual(["l1-out-voltage", "l1-out-current"]);
    expect(expectedOutputIds("l2")).toEqual([
      "l2-out-bulb-voltage",
      "l2-out-bulb-current",
      "l2-out-bulb-power",
      "l2-out-total-current",
    ]);
    const l1 = makeExploreFixture("l1");
    expect(expectedOutputIds("l1").some((id) => id.includes("power"))).toBe(false);
    expect(l1.outputs.some((output) => output.unit === "W")).toBe(false);
  });

  it("Lesson 1 doubles the voltage and the current", () => {
    // Inputs: V = 6 V, R = 3 Ω.
    // Voltage: before 6, after 2 × 6 = 12.
    // Current: before 6 ÷ 3 = 2 A, after 12 ÷ 3 = 4 A.
    const values = computeExplore("l1", makeExploreFixture("l1"));
    expect(Object.keys(values)).toEqual(expectedOutputIds("l1"));
    expect(values["l1-out-voltage"]).toEqual({ before: 6, after: 12 });
    expect(values["l1-out-current"]).toEqual({ before: 2, after: 4 });
  });

  it("Lesson 2 keeps the first bulb unchanged and doubles the total current", () => {
    // Inputs: V = 6 V, R1 = 6 Ω, R2 = 6 Ω.
    // Bulb voltage: 6 before and after (ideal battery).
    // Bulb current: 6 ÷ 6 = 1 A before and after.
    // Bulb power: 6² ÷ 6 = 36 ÷ 6 = 6 W before and after.
    // Total current before: 6 ÷ 6 = 1 A.
    // Total current after: parallel resistance = 6 × 6 ÷ (6 + 6) = 3 Ω, so 6 ÷ 3 = 2 A (1 + 1).
    const values = computeExplore("l2", makeExploreFixture("l2"));
    expect(Object.keys(values)).toEqual(expectedOutputIds("l2"));
    expect(values["l2-out-bulb-voltage"]).toEqual({ before: 6, after: 6 });
    expect(values["l2-out-bulb-current"]).toEqual({ before: 1, after: 1 });
    expect(values["l2-out-bulb-power"]).toEqual({ before: 6, after: 6 });
    expect(values["l2-out-total-current"]).toEqual({ before: 1, after: 2 });
  });

  it("does not round", () => {
    // Inputs: V = 1 V, R = 3 Ω. Current before 1 ÷ 3, after 2 ÷ 3, with all digits kept.
    const data = makeExploreFixture("l1");
    data.quantities[0].value = 1;
    const values = computeExplore("l1", data);
    expect(values["l1-out-current"]).toEqual({ before: 1 / 3, after: 2 / 3 });
  });

  it("throws when a quantity is missing", () => {
    const data = makeExploreFixture("l1");
    data.quantities.pop();
    expect(() => computeExplore("l1", data)).toThrowError(/l1-q-resistance/);
  });
});

describe("selectOutcome", () => {
  it("Lesson 1 selects the ratio 2 option", () => {
    // Inputs: V = 6 V, R = 3 Ω. Current before 6 ÷ 3 = 2 A, after 12 ÷ 3 = 4 A.
    // Ratio = 4 ÷ 2 = 2, so only the option with value 2 matches (0.5, 1 and 4 do not).
    const data = makeExploreFixture("l1");
    expect(selectOutcome("l1", data, computeExplore("l1", data))).toBe("l1-opt-3");
  });

  it("Lesson 2 selects the same option", () => {
    // Inputs: V = 6 V, R1 = R2 = 6 Ω. First bulb power: 6² ÷ 6 = 6 W before and 6 W after.
    // |6 − 6| = 0 is within 1e-12 × 6, so only `same` matches.
    const data = makeExploreFixture("l2");
    expect(selectOutcome("l2", data, computeExplore("l2", data))).toBe("l2-opt-2");
  });

  it("Lesson 1 throws when two options match", () => {
    // Ratio is 2. Two options with value 2 give a count of 2.
    const data = makeExploreFixture("l1");
    data.options[3].expect = { kind: "ratio", value: 2 };
    expect(() => selectOutcome("l1", data, computeExplore("l1", data))).toThrowError(/l1.*2/);
  });

  it("Lesson 1 throws when no option matches", () => {
    // Ratio is 2. Options with values 0.5, 1, 3 and 4 give a count of 0.
    const data = makeExploreFixture("l1");
    data.options[2].expect = { kind: "ratio", value: 3 };
    expect(() => selectOutcome("l1", data, computeExplore("l1", data))).toThrowError(/l1.*0/);
  });

  it("Lesson 2 throws when two options match", () => {
    // Power is 6 W before and after. Two `same` options give a count of 2.
    const data = makeExploreFixture("l2");
    data.options[0].expect = { kind: "compare", relation: "same" };
    expect(() => selectOutcome("l2", data, computeExplore("l2", data))).toThrowError(/l2.*2/);
  });

  it("Lesson 2 throws when no option matches", () => {
    // Power is 6 W before and after. Options `less` and `greater` only give a count of 0.
    const data = makeExploreFixture("l2");
    data.options[1].expect = { kind: "compare", relation: "greater" };
    expect(() => selectOutcome("l2", data, computeExplore("l2", data))).toThrowError(/l2.*0/);
  });
});

describe("exploreCircuitModel", () => {
  const decimalsFor = (id: string): number => (id.length > 0 ? 1 : 0);

  it("Lesson 1 shows one bulb, brighter after, with the ammeter text", () => {
    // Inputs: V = 6 V, R = 3 Ω. Current before 6 ÷ 3 = 2 A, after 12 ÷ 3 = 4 A.
    // Bulb label is the resistance, 3 Ω. The bulb is normal before and bright after.
    const data = makeExploreFixture("l1");
    const values = computeExplore("l1", data);
    const before = exploreCircuitModel({ data, values, side: "before", decimalsFor });
    const after = exploreCircuitModel({ data, values, side: "after", decimalsFor });
    expect(before.bulbs).toHaveLength(1);
    expect(after.bulbs).toHaveLength(1);
    expect(before.bulbs[0].state).toBe("lit");
    expect(before.bulbs[0].brightness).toBe("normal");
    expect(after.bulbs[0].state).toBe("lit");
    expect(after.bulbs[0].brightness).toBe("bright");
    expect(before.bulbs[0].id).toBe(after.bulbs[0].id);
    expect(before.bulbs[0].label).toEqual({ kind: "text", text: `${displayNumber(3, decimalsFor("l1-q-resistance"))} \u03A9` });
    const d = decimalsFor("l1-out-current");
    expect(before.ammeterText).toBe(`${displayNumber(2, d)} A`);
    expect(after.ammeterText).toBe(`${displayNumber(4, d)} A`);
    expect(before.replayToken).toBe("static");
    expect(after.replayToken).toBe("static");
  });

  it("Lesson 2 shows one bulb before and two after, with no ammeter", () => {
    // Inputs: V = 6 V, two 6 Ω bulbs. One bulb before, two in parallel after, each at normal.
    const data = makeExploreFixture("l2");
    const values = computeExplore("l2", data);
    const before = exploreCircuitModel({ data, values, side: "before", decimalsFor });
    const after = exploreCircuitModel({ data, values, side: "after", decimalsFor });
    expect(before.bulbs).toHaveLength(1);
    expect(after.bulbs).toHaveLength(2);
    expect(after.arrangement).toBe("parallel");
    for (const bulb of [...before.bulbs, ...after.bulbs]) {
      expect(bulb.state).toBe("lit");
      expect(bulb.brightness).toBe("normal");
    }
    expect(new Set(after.bulbs.map((bulb) => bulb.id)).size).toBe(2);
    expect(before.ammeterText).toBeNull();
    expect(after.ammeterText).toBeNull();
  });

  it("never has more than 3 bulbs and throws for 4", () => {
    for (const slot of SLOTS) {
      const data = makeExploreFixture(slot);
      const values = computeExplore(slot, data);
      for (const side of ["before", "after"] as const) {
        expect(exploreCircuitModel({ data, values, side, decimalsFor }).bulbs.length).toBeLessThanOrEqual(3);
      }
    }
    const data = makeExploreFixture("l2");
    const bulb = data.circuits.after.bulbs[0];
    data.circuits.after.bulbs = [bulb, bulb, bulb, bulb];
    expect(() => exploreCircuitModel({ data, values: computeExplore("l2", data), side: "after", decimalsFor })).toThrowError(Error);
  });

  it("does not depend on any Answer_State", () => {
    // The input has no Answer_State field, so the same input always gives the same model.
    const data = makeExploreFixture("l1");
    const values = computeExplore("l1", data);
    const first = exploreCircuitModel({ data, values, side: "after", decimalsFor });
    const second = exploreCircuitModel({ data, values, side: "after", decimalsFor });
    expect(second).toEqual(first);
  });
});

function withInputs(slot: LessonId, inputs: readonly number[]): ReturnType<typeof makeExploreFixture> {
  const data = makeExploreFixture(slot);
  inputs.forEach((value, index) => {
    data.quantities[index].value = value;
  });
  return data;
}

describe("selectOutcome picks exactly one option", () => {
  it("Feature: physics-app, Property 13: The Outcome_Function picks exactly one option", { timeout: 120_000 }, () => {
    // Hand-worked example, Lesson 1 with V = 12 V and R = 10 Ω:
    //   current before = 12 ÷ 10 = 1.2 A, after = (2 × 12) ÷ 10 = 2.4 A, ratio = 2.4 ÷ 1.2 = 2.
    //   Only the option with `ratio` 2 (l1-opt-3) matches; 0.5, 1 and 4 do not.
    // Lesson 2 with V = 6 V and bulbs of 6 Ω and 10 Ω:
    //   first bulb power before = 6² ÷ 6 = 6 W, after = 6² ÷ 6 = 6 W (ideal battery, branch unchanged).
    //   Only `same` (l2-opt-2) matches.
    // Grid sizes: Lesson 1 has 6 × 6 = 36 inputs, Lesson 2 has 4 × 4 × 4 = 64 inputs.
    const l1Voltages = [1, 3, 6, 9, 12, 230];
    const l1Resistances = [1, 2, 3, 10, 100, 470];
    const l2Voltages = [3, 6, 12, 230];
    const l2Resistances = [1, 6, 10, 100];

    let checked = 0;
    for (const v of l1Voltages) {
      for (const r of l1Resistances) {
        const data = withInputs("l1", [v, r]);
        expect(selectOutcome("l1", data, computeExplore("l1", data))).toBe("l1-opt-3");
        checked += 1;
      }
    }
    expect(checked).toBe(36);

    for (const v of l2Voltages) {
      for (const r1 of l2Resistances) {
        for (const r2 of l2Resistances) {
          const data = withInputs("l2", [v, r1, r2]);
          expect(selectOutcome("l2", data, computeExplore("l2", data))).toBe("l2-opt-2");
          checked += 1;
        }
      }
    }
    expect(checked).toBe(100);

    // Broken option lists: two matches and no match, in each Lesson. Each throws an Error naming the slot.
    const twoL1 = makeExploreFixture("l1");
    twoL1.options[3].expect = { kind: "ratio", value: 2 };
    const noneL1 = makeExploreFixture("l1");
    noneL1.options[2].expect = { kind: "ratio", value: 3 };
    const twoL2 = makeExploreFixture("l2");
    twoL2.options[0].expect = { kind: "compare", relation: "same" };
    const noneL2 = makeExploreFixture("l2");
    noneL2.options[1].expect = { kind: "compare", relation: "greater" };
    const broken: [LessonId, ReturnType<typeof makeExploreFixture>][] = [
      ["l1", twoL1],
      ["l1", noneL1],
      ["l2", twoL2],
      ["l2", noneL2],
    ];
    for (const [slot, data] of broken) {
      const values = computeExplore(slot, data);
      expect(() => selectOutcome(slot, data, values)).toThrowError(Error);
      expect(() => selectOutcome(slot, data, values)).toThrowError(new RegExp(slot));
      checked += 1;
    }
    expect(checked).toBe(104);
    expect(checked).toBeGreaterThan(0);

    // The same grids on the real data: its options and ids, with the grid values as quantities.
    let realChecked = 0;
    for (const v of l1Voltages) {
      for (const r of l1Resistances) {
        const data = realWithInputs("l1", [v, r]);
        expect(selectOutcome("l1", data, computeExplore("l1", data))).toBe("l1-opt-3");
        realChecked += 1;
      }
    }
    for (const v of l2Voltages) {
      for (const r1 of l2Resistances) {
        for (const r2 of l2Resistances) {
          const data = realWithInputs("l2", [v, r1, r2]);
          expect(selectOutcome("l2", data, computeExplore("l2", data))).toBe("l2-opt-2");
          realChecked += 1;
        }
      }
    }
    expect(realChecked).toBe(100);
  });
});

function realWithInputs(slot: LessonId, inputs: readonly number[]): ExploreData {
  const data = structuredClone(REAL[slot]);
  inputs.forEach((value, index) => {
    data.quantities[index].value = value;
  });
  return data;
}

describe("real Explore_Data (EXPLORE_L1, EXPLORE_L2)", () => {
  it("passes validateExploreData for both slots", () => {
    expect(validateExploreData(EXPLORE_L1, "l1")).toEqual([]);
    expect(validateExploreData(EXPLORE_L2, "l2")).toEqual([]);
  });

  it("has 4 ratio options in Lesson 1 and 3 compare options in Lesson 2, with fixed id patterns", () => {
    expect(EXPLORE_L1.options.map((o) => o.id)).toEqual(["l1-opt-1", "l1-opt-2", "l1-opt-3", "l1-opt-4"]);
    expect(EXPLORE_L1.options.every((o) => o.expect.kind === "ratio")).toBe(true);
    expect(EXPLORE_L2.options.map((o) => o.id)).toEqual(["l2-opt-1", "l2-opt-2", "l2-opt-3"]);
    expect(EXPLORE_L2.options.every((o) => o.expect.kind === "compare")).toBe(true);
    for (const o of EXPLORE_L1.options) expect(o.id).toMatch(/^l1-opt-[1-4]$/);
    for (const o of EXPLORE_L2.options) expect(o.id).toMatch(/^l2-opt-[1-3]$/);
  });

  it("has at most 3 bulbs in every circuit and uses U+03A9 for ohm", () => {
    for (const data of [EXPLORE_L1, EXPLORE_L2]) {
      expect(data.circuits.before.bulbs.length).toBeLessThanOrEqual(3);
      expect(data.circuits.after.bulbs.length).toBeLessThanOrEqual(3);
      for (const q of data.quantities) expect(q.unit).not.toContain("\u2126");
    }
    expect(EXPLORE_L1.quantities[1].unit).toBe("\u03A9");
  });

  it("Lesson 1 selects l1-opt-3", () => {
    // V = 3 V, R = 5 Ω. Current before 3 ÷ 5 = 0.6 A, after (2 × 3) ÷ 5 = 6 ÷ 5 = 1.2 A.
    // Ratio = 1.2 ÷ 0.6 = 2, so only the option with ratio 2 (l1-opt-3) matches.
    const values = computeExplore("l1", EXPLORE_L1);
    expect(values["l1-out-voltage"].before).toBeCloseTo(3, 12);
    expect(values["l1-out-voltage"].after).toBeCloseTo(6, 12);
    expect(values["l1-out-current"].before).toBeCloseTo(0.6, 12);
    expect(values["l1-out-current"].after).toBeCloseTo(1.2, 12);
    expect(selectOutcome("l1", EXPLORE_L1, values)).toBe("l1-opt-3");
  });

  it("Lesson 2 selects l2-opt-2", () => {
    // V = 6 V, bulbs 15 Ω and 15 Ω. First bulb: voltage 6 V before and after (ideal battery),
    // current 6 ÷ 15 = 0.4 A before and after, power 6² ÷ 15 = 36 ÷ 15 = 2.4 W before and after.
    // Total current: 0.4 A before; after 0.4 + 0.4 = 0.8 A (parallel 15 Ω ∥ 15 Ω = 7.5 Ω, 6 ÷ 7.5 = 0.8 A).
    // Power is the same, so only `same` (l2-opt-2) matches.
    const values = computeExplore("l2", EXPLORE_L2);
    expect(values["l2-out-bulb-voltage"].before).toBeCloseTo(6, 12);
    expect(values["l2-out-bulb-voltage"].after).toBeCloseTo(6, 12);
    expect(values["l2-out-bulb-current"].before).toBeCloseTo(0.4, 12);
    expect(values["l2-out-bulb-current"].after).toBeCloseTo(0.4, 12);
    expect(values["l2-out-bulb-power"].before).toBeCloseTo(2.4, 12);
    expect(values["l2-out-bulb-power"].after).toBeCloseTo(2.4, 12);
    expect(values["l2-out-total-current"].before).toBeCloseTo(0.4, 12);
    expect(values["l2-out-total-current"].after).toBeCloseTo(0.8, 12);
    expect(selectOutcome("l2", EXPLORE_L2, values)).toBe("l2-opt-2");
  });
});

describe("batteryOutputId [fixture]", () => {
  it("accepts the fixture and reports a wrong or missing id at its path", () => {
    for (const slot of SLOTS) {
      expect(validateExploreData(makeExploreFixture(slot), slot)).toEqual([]);
    }
    const wrong = mutated("l1", (d) => {
      d.circuits.after.batteryOutputId = "l1-out-current";
    });
    const missing = mutated("l2", (d) => {
      delete d.circuits.before.batteryOutputId;
    });
    expect(validateExploreData(wrong, "l1")).toEqual(["$.circuits.after.batteryOutputId"]);
    expect(validateExploreData(missing, "l2")).toEqual(["$.circuits.before.batteryOutputId"]);
  });

  it("labels the battery with displayNumber(value, decimals), a space and the unit", () => {
    // Lesson 1, V = 6 V in the fixture: before is 6 V, after is 2 x 6 = 12 V.
    // Lesson 2, V = 6 V: the bulb voltage is 6 V on both sides.
    const decimalsFor = (id: string): number => (id.length > 0 ? 1 : 0);
    const l1 = makeExploreFixture("l1");
    const l1Values = computeExplore("l1", l1);
    const d1 = decimalsFor("l1-out-voltage");
    expect(exploreCircuitModel({ data: l1, values: l1Values, side: "before", decimalsFor }).batteryLabel).toBe(`${displayNumber(6, d1)} V`);
    expect(exploreCircuitModel({ data: l1, values: l1Values, side: "after", decimalsFor }).batteryLabel).toBe(`${displayNumber(12, d1)} V`);
    const l2 = makeExploreFixture("l2");
    const l2Values = computeExplore("l2", l2);
    const d2 = decimalsFor("l2-out-bulb-voltage");
    for (const side of ["before", "after"] as const) {
      expect(exploreCircuitModel({ data: l2, values: l2Values, side, decimalsFor }).batteryLabel).toBe(`${displayNumber(6, d2)} V`);
    }
  });

  it("throws an Error naming the id when the value is missing", () => {
    const data = makeExploreFixture("l1");
    expect(() => exploreCircuitModel({ data, values: { "l1-out-current": { before: 2, after: 4 } }, side: "before", decimalsFor: () => 1 })).toThrowError(/l1-out-voltage/);
  });
});
