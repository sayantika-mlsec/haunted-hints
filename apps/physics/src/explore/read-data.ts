import type { LessonId } from "../start-hash";
import { findNonJsonPath } from "./plain-json";
import { BATTERY_OUTPUT_ID, EXPLORE_IDS } from "./types";
import type { ExploreData } from "./types";

type Rec = Record<string, unknown>;

const OHM_SIGN = String.fromCharCode(0x2126);
const OPTION_COUNT: Record<LessonId, number> = { l1: 4, l2: 3 };
const EXPECT_KIND: Record<LessonId, string> = { l1: "ratio", l2: "compare" };
const BULB_COUNTS: Record<LessonId, { before: number; after: number }> = {
  l1: { before: 1, after: 1 },
  l2: { before: 1, after: 2 },
};
const AMMETER_ID: Record<LessonId, string | null> = { l1: "l1-out-current", l2: null };
const MAX_BULBS = 3;

function isRec(value: unknown): value is Rec {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNum(value: unknown): value is number {
  return typeof value === "number" && Math.abs(value) < Infinity;
}

function isStr(value: unknown): value is string {
  return typeof value === "string";
}

function goodUnit(value: unknown): boolean {
  return isStr(value) && value.length > 0 && !value.includes(OHM_SIGN);
}

function sameSet(found: readonly string[], fixed: readonly string[]): boolean {
  return found.length === fixed.length && fixed.every((id) => found.includes(id));
}

/** Checks the id list against the fixed set and reports each duplicate and a wrong set. */
function checkIds(ids: unknown[], fixed: readonly string[], path: string, errors: string[]): void {
  const seen: string[] = [];
  ids.forEach((id, i) => {
    if (!isStr(id)) return;
    if (seen.includes(id)) errors.push(`${path}[${i}].id`);
    seen.push(id);
  });
  if (!sameSet(seen, fixed) || seen.length !== ids.length) {
    if (!errors.includes(path)) errors.push(path);
  }
}

function checkCircuit(
  circuit: unknown,
  path: string,
  quantityIds: string[],
  outputIds: string[],
  errors: string[],
): number {
  if (!isRec(circuit)) {
    errors.push(path);
    return -1;
  }
  if (circuit.arrangement !== "single" && circuit.arrangement !== "parallel") errors.push(`${path}.arrangement`);
  const ammeter = circuit.ammeterOutputId;
  if (ammeter !== null && !isStr(ammeter)) errors.push(`${path}.ammeterOutputId`);
  else if (isStr(ammeter) && !outputIds.includes(ammeter)) errors.push(`${path}.ammeterOutputId`);
  const bulbs = circuit.bulbs;
  if (!Array.isArray(bulbs)) {
    errors.push(`${path}.bulbs`);
    return -1;
  }
  if (bulbs.length < 1 || bulbs.length > MAX_BULBS) errors.push(`${path}.bulbs`);
  bulbs.forEach((bulb: unknown, i) => {
    const at = `${path}.bulbs[${i}]`;
    if (!isRec(bulb)) {
      errors.push(at);
      return;
    }
    if (!isStr(bulb.quantityId) || !quantityIds.includes(bulb.quantityId)) errors.push(`${at}.quantityId`);
    if (bulb.brightness !== "normal" && bulb.brightness !== "bright") errors.push(`${at}.brightness`);
    if (bulb.nameKey !== undefined && !isStr(bulb.nameKey)) errors.push(`${at}.nameKey`);
  });
  return bulbs.length;
}

/** Returns one path per failed check. An empty list means the data is valid for the slot. */
export function validateExploreData(data: unknown, slot: LessonId): string[] {
  const nonJson = findNonJsonPath(data, "$");
  if (nonJson !== null) return [nonJson];
  if (!isRec(data)) return ["$"];

  const errors: string[] = [];
  const fixed = EXPLORE_IDS[slot];

  if (!isStr(data.legendKey)) errors.push("$.legendKey");
  if (!isStr(data.actionKey)) errors.push("$.actionKey");

  // quantities
  const quantityIds: string[] = [];
  if (!Array.isArray(data.quantities)) errors.push("$.quantities");
  else {
    data.quantities.forEach((q: unknown, i) => {
      const at = `$.quantities[${i}]`;
      if (!isRec(q)) {
        errors.push(at);
        return;
      }
      if (!isStr(q.id)) errors.push(`${at}.id`);
      else quantityIds.push(q.id);
      if (!isNum(q.value)) errors.push(`${at}.value`);
      if (!goodUnit(q.unit)) errors.push(`${at}.unit`);
    });
    checkIds(
      data.quantities.map((q: unknown) => (isRec(q) ? q.id : undefined)),
      fixed.quantityIds,
      "$.quantities",
      errors,
    );
  }

  // outputs
  const outputIds: string[] = [];
  if (!Array.isArray(data.outputs)) errors.push("$.outputs");
  else {
    data.outputs.forEach((o: unknown, i) => {
      const at = `$.outputs[${i}]`;
      if (!isRec(o)) {
        errors.push(at);
        return;
      }
      if (!isStr(o.id)) errors.push(`${at}.id`);
      else outputIds.push(o.id);
      if (!isStr(o.labelKey)) errors.push(`${at}.labelKey`);
      if (!goodUnit(o.unit)) errors.push(`${at}.unit`);
    });
    checkIds(
      data.outputs.map((o: unknown) => (isRec(o) ? o.id : undefined)),
      fixed.outputIds,
      "$.outputs",
      errors,
    );
  }

  // options
  if (!Array.isArray(data.options)) errors.push("$.options");
  else {
    const pattern = new RegExp(`^${slot}-opt-[1-9][0-9]*$`);
    const seen: string[] = [];
    if (data.options.length !== OPTION_COUNT[slot]) errors.push("$.options");
    data.options.forEach((opt: unknown, i) => {
      const at = `$.options[${i}]`;
      if (!isRec(opt)) {
        errors.push(at);
        return;
      }
      if (!isStr(opt.id) || !pattern.test(opt.id)) errors.push(`${at}.id`);
      else if (seen.includes(opt.id)) errors.push(`${at}.id`);
      else seen.push(opt.id);
      if (!isStr(opt.labelKey)) errors.push(`${at}.labelKey`);
      const expect = opt.expect;
      if (!isRec(expect) || expect.kind !== EXPECT_KIND[slot]) errors.push(`${at}.expect.kind`);
      else if (expect.kind === "ratio") {
        if (!isNum(expect.value)) errors.push(`${at}.expect.value`);
      } else if (expect.relation !== "less" && expect.relation !== "same" && expect.relation !== "greater") {
        errors.push(`${at}.expect.relation`);
      }
    });
  }

  // summary
  if (data.summaryOutputId !== fixed.summaryOutputId || !outputIds.includes(fixed.summaryOutputId)) {
    errors.push("$.summaryOutputId");
  }

  // circuits
  if (!isRec(data.circuits)) errors.push("$.circuits");
  else {
    const before = checkCircuit(data.circuits.before, "$.circuits.before", quantityIds, outputIds, errors);
    const after = checkCircuit(data.circuits.after, "$.circuits.after", quantityIds, outputIds, errors);
    if (before >= 0 && before !== BULB_COUNTS[slot].before && !errors.includes("$.circuits.before.bulbs")) {
      errors.push("$.circuits.before.bulbs");
    }
    if (after >= 0 && after !== BULB_COUNTS[slot].after && !errors.includes("$.circuits.after.bulbs")) {
      errors.push("$.circuits.after.bulbs");
    }
    for (const side of ["before", "after"] as const) {
      const circuit = data.circuits[side];
      if (isRec(circuit) && circuit.ammeterOutputId !== AMMETER_ID[slot]) {
        const at = `$.circuits.${side}.ammeterOutputId`;
        if (!errors.includes(at)) errors.push(at);
      }
      if (isRec(circuit)) {
        const id = circuit.batteryOutputId;
        if (id !== BATTERY_OUTPUT_ID[slot] || !outputIds.includes(BATTERY_OUTPUT_ID[slot])) {
          errors.push(`$.circuits.${side}.batteryOutputId`);
        }
      }
    }
  }

  return errors;
}

/** Returns the data when valid for the slot. Throws an `Error` listing every failing path otherwise. */
export function readExploreData(data: unknown, slot: LessonId): ExploreData {
  const errors = validateExploreData(data, slot);
  if (errors.length > 0) {
    throw new Error(`Explore data for ${slot} is invalid at: ${errors.join(", ")}`);
  }
  return data as ExploreData;
}

/** Every catalogue key the explore data names. */
export function exploreKeys(data: ExploreData): string[] {
  return [
    data.legendKey,
    data.actionKey,
    ...data.options.map((o) => o.labelKey),
    ...data.outputs.map((o) => o.labelKey),
  ];
}
