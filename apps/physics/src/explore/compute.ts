import { ohmCurrent, parallelResistance, powerFromVoltageResistance } from "../physics/index";
import type { LessonId } from "../start-hash";
import { EXPLORE_IDS } from "./types";
import type { ExploreData } from "./types";

export type ExploreValues = Readonly<Record<string, { before: number; after: number }>>;

/** The Lesson 1 action doubles the voltage. */
export const VOLTAGE_FACTOR = 2;

/** The output ids that `computeExplore` returns for a slot. */
export function expectedOutputIds(slot: LessonId): string[] {
  return [...EXPLORE_IDS[slot].outputIds];
}

function quantityValue(data: ExploreData, id: string): number {
  const found = data.quantities.find((quantity) => quantity.id === id);
  if (found === undefined) {
    throw new Error(`computeExplore: quantity ${id} is missing`);
  }
  return found.value;
}

/** Before and after values for every output of the slot. Values are never rounded. */
export function computeExplore(slot: LessonId, data: ExploreData): ExploreValues {
  if (slot === "l1") {
    const voltage = quantityValue(data, "l1-q-voltage");
    const resistance = quantityValue(data, "l1-q-resistance");
    const doubled = VOLTAGE_FACTOR * voltage;
    return {
      "l1-out-voltage": { before: voltage, after: doubled },
      "l1-out-current": { before: ohmCurrent(voltage, resistance), after: ohmCurrent(doubled, resistance) },
    };
  }
  const voltage = quantityValue(data, "l2-q-voltage");
  const first = quantityValue(data, "l2-q-bulb-1");
  const second = quantityValue(data, "l2-q-bulb-2");
  const bulbCurrent = ohmCurrent(voltage, first);
  const bulbPower = powerFromVoltageResistance(voltage, first);
  return {
    "l2-out-bulb-voltage": { before: voltage, after: voltage },
    "l2-out-bulb-current": { before: bulbCurrent, after: bulbCurrent },
    "l2-out-bulb-power": { before: bulbPower, after: bulbPower },
    "l2-out-total-current": {
      before: bulbCurrent,
      after: ohmCurrent(voltage, parallelResistance([first, second])),
    },
  };
}
