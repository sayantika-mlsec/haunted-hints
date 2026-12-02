import type { CircuitTable } from "../src/practise/practise-circuit-model";
import { BATTERY_GIVEN_MAP } from "./battery-map";

/** The slice of the battery map for one Problem: the Steps whose id starts with `<problemId>-s`. */
function batterySlice(problemId: string): Readonly<Record<string, string | null>> {
  const out: Record<string, string | null> = {};
  for (const [stepId, givenId] of Object.entries(BATTERY_GIVEN_MAP)) {
    if (stepId.startsWith(`${problemId}-s`)) out[stepId] = givenId;
  }
  return out;
}

/** Bulbs of the practise circuit, by Problem id. */
export const CIRCUIT_TABLE: CircuitTable = {
  "ohm-1": { arrangement: "single", bulbs: [{ kind: "unknown" }], batteryGivenByStep: batterySlice("ohm-1") },
  "series-1": {
    arrangement: "series",
    bulbs: [
      { kind: "given", givenId: "series-1-g2", nameKey: "physics.circuit.bulb-name.first" },
      { kind: "given", givenId: "series-1-g3", nameKey: "physics.circuit.bulb-name.second" },
    ],
    batteryGivenByStep: batterySlice("series-1"),
  },
  "parallel-1": {
    arrangement: "parallel",
    bulbs: [
      { kind: "given", givenId: "parallel-1-g2", nameKey: "physics.circuit.bulb-name.first" },
      { kind: "given", givenId: "parallel-1-g3", nameKey: "physics.circuit.bulb-name.second" },
    ],
    batteryGivenByStep: batterySlice("parallel-1"),
  },
  "power-1": { arrangement: "single", bulbs: [{ kind: "unknown" }], batteryGivenByStep: batterySlice("power-1") },
  "energy-1": {
    arrangement: "single",
    bulbs: [{ kind: "given", givenId: "energy-1-g1" }],
    batteryGivenByStep: batterySlice("energy-1"),
  },
};
