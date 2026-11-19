import type { CircuitTable } from "../src/practise/practise-circuit-model";

/** Bulbs of the practise circuit, by Problem id. */
export const CIRCUIT_TABLE: CircuitTable = {
  "ohm-1": { arrangement: "single", bulbs: [{ kind: "unknown" }] },
  "series-1": {
    arrangement: "series",
    bulbs: [
      { kind: "given", givenId: "series-1-g2" },
      { kind: "given", givenId: "series-1-g3" },
    ],
  },
  "parallel-1": {
    arrangement: "parallel",
    bulbs: [
      { kind: "given", givenId: "parallel-1-g2" },
      { kind: "given", givenId: "parallel-1-g3" },
    ],
  },
  "power-1": { arrangement: "single", bulbs: [{ kind: "unknown" }] },
  "energy-1": { arrangement: "single", bulbs: [{ kind: "given", givenId: "energy-1-g1" }] },
};
