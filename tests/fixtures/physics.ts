// ---------------------------------------------------------------------------
// Grid fixtures for the physics tests. Every parameter is required, with no
// default value and no optional marker.
// ---------------------------------------------------------------------------

import type { Catalogues } from "skeleton";
import { KEYS } from "../../apps/physics/src/keys";
import type { LessonId } from "../../apps/physics/src/start-hash";
import type { ExploreData } from "../../apps/physics/src/explore/types";

/** Fixed values used to enumerate inputs: ohm, volt and watt scale numbers. */
export const GRID: readonly number[] = [0.5, 1, 2, 3.3, 10, 47, 220, 1000];

/**
 * Every list of `values` with a length from `minLength` to `maxLength`
 * (inclusive), shorter lists first. Values may repeat within a list.
 */
export function lists<T>(minLength: number, maxLength: number, values: readonly T[]): T[][] {
  const out: T[][] = [];
  let level: T[][] = [[]];
  for (let length = 1; length <= maxLength; length++) {
    const next: T[][] = [];
    for (const prefix of level) {
      for (const value of values) next.push([...prefix, value]);
    }
    level = next;
    if (length >= minLength) out.push(...level);
  }
  if (minLength <= 0) out.unshift([]);
  return out;
}

/** Every ordering of the items in `list`, in a fixed order. */
export function permutations<T>(list: readonly T[]): T[][] {
  if (list.length <= 1) return [[...list]];
  const out: T[][] = [];
  list.forEach((item, index) => {
    const rest = [...list.slice(0, index), ...list.slice(index + 1)];
    for (const tail of permutations(rest)) out.push([item, ...tail]);
  });
  return out;
}

/**
 * `count` strings of 1 to 8 characters from `alphabet`, produced by a small
 * seeded generator (mulberry32). The same arguments always give the same list.
 */
export function seededStrings(seed: number, count: number, alphabet: string): string[] {
  let state = seed >>> 0;
  const nextUnit = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: string[] = [];
  for (let n = 0; n < count; n++) {
    const length = 1 + Math.floor(nextUnit() * 8);
    let text = "";
    for (let c = 0; c < length; c++) text += alphabet[Math.floor(nextUnit() * alphabet.length)] ?? "";
    out.push(text);
  }
  return out;
}

/**
 * Valid explore data for one slot. Lesson 1: 6 V and 3 Ω, four ratio options.
 * Lesson 2: 6 V and two 6 Ω bulbs, three compare options. Each call returns a fresh object.
 */
export function makeExploreFixture(slot: LessonId): ExploreData {
  const OMEGA = "\u03A9";
  if (slot === "l1") {
    return {
      quantities: [
        { id: "l1-q-voltage", value: 6, unit: "V" },
        { id: "l1-q-resistance", value: 3, unit: OMEGA },
      ],
      options: [
        { id: "l1-opt-1", labelKey: "fixture.explore.l1.option.1", expect: { kind: "ratio", value: 0.5 } },
        { id: "l1-opt-2", labelKey: "fixture.explore.l1.option.2", expect: { kind: "ratio", value: 1 } },
        { id: "l1-opt-3", labelKey: "fixture.explore.l1.option.3", expect: { kind: "ratio", value: 2 } },
        { id: "l1-opt-4", labelKey: "fixture.explore.l1.option.4", expect: { kind: "ratio", value: 4 } },
      ],
      legendKey: "fixture.explore.l1.legend",
      actionKey: "fixture.explore.l1.action",
      outputs: [
        { id: "l1-out-voltage", labelKey: "fixture.explore.l1.output.voltage", unit: "V" },
        { id: "l1-out-current", labelKey: "fixture.explore.l1.output.current", unit: "A" },
      ],
      summaryOutputId: "l1-out-current",
      circuits: {
        before: {
          arrangement: "single",
          bulbs: [{ quantityId: "l1-q-resistance", brightness: "normal" }],
          ammeterOutputId: "l1-out-current",
        },
        after: {
          arrangement: "single",
          bulbs: [{ quantityId: "l1-q-resistance", brightness: "bright" }],
          ammeterOutputId: "l1-out-current",
        },
      },
    };
  }
  return {
    quantities: [
      { id: "l2-q-voltage", value: 6, unit: "V" },
      { id: "l2-q-bulb-1", value: 6, unit: OMEGA },
      { id: "l2-q-bulb-2", value: 6, unit: OMEGA },
    ],
    options: [
      { id: "l2-opt-1", labelKey: "fixture.explore.l2.option.1", expect: { kind: "compare", relation: "less" } },
      { id: "l2-opt-2", labelKey: "fixture.explore.l2.option.2", expect: { kind: "compare", relation: "same" } },
      { id: "l2-opt-3", labelKey: "fixture.explore.l2.option.3", expect: { kind: "compare", relation: "greater" } },
    ],
    legendKey: "fixture.explore.l2.legend",
    actionKey: "fixture.explore.l2.action",
    outputs: [
      { id: "l2-out-bulb-voltage", labelKey: "fixture.explore.l2.output.bulb-voltage", unit: "V" },
      { id: "l2-out-bulb-current", labelKey: "fixture.explore.l2.output.bulb-current", unit: "A" },
      { id: "l2-out-bulb-power", labelKey: "fixture.explore.l2.output.bulb-power", unit: "W" },
      { id: "l2-out-total-current", labelKey: "fixture.explore.l2.output.total-current", unit: "A" },
    ],
    summaryOutputId: "l2-out-bulb-power",
    circuits: {
      before: {
        arrangement: "single",
        bulbs: [{ quantityId: "l2-q-bulb-1", brightness: "normal" }],
        ammeterOutputId: null,
      },
      after: {
        arrangement: "parallel",
        bulbs: [
          { quantityId: "l2-q-bulb-1", brightness: "normal" },
          { quantityId: "l2-q-bulb-2", brightness: "normal" },
        ],
        ammeterOutputId: null,
      },
    },
  };
}

/** Every string leaf of `KEYS`, the three ordinals included, in declaration order. */
export function collectStructuralKeys(): string[] {
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === "string") out.push(node);
    else if (Array.isArray(node)) node.forEach(walk);
    else if (node !== null && typeof node === "object") Object.values(node).forEach(walk);
  };
  walk(KEYS);
  return out;
}

/** Test text for a key: the key in square brackets. */
export function markerT(key: string): string {
  return "[" + key + "]";
}

/** A two-language catalogue with a marker text for each key. Bengali entries are `needs-review`. */
export function physicsKeyCatalogue(keys: readonly string[]): Catalogues {
  const en: Catalogues["en"] = {};
  const bn: Catalogues["bn"] = {};
  for (const key of keys) {
    en[key] = markerT(key);
    bn[key] = { text: "(bn) " + markerT(key), review: "needs-review" };
  }
  return { en, bn };
}
