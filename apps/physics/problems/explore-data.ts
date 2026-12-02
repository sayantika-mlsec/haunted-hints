import type { ExploreData } from "../src/explore/types";

/** Lesson 1 explore: the voltage doubles. Plain JSON, keys only. */
export const EXPLORE_L1: ExploreData = {
  legendKey: "physics.explore.l1.legend",
  actionKey: "physics.explore.l1.action",
  summaryOutputId: "l1-out-current",
  quantities: [
    { id: "l1-q-voltage", value: 3, unit: "V" },
    { id: "l1-q-resistance", value: 5, unit: "\u03A9" },
  ],
  outputs: [
    { id: "l1-out-voltage", labelKey: "physics.explore.l1.output.voltage", unit: "V" },
    { id: "l1-out-current", labelKey: "physics.explore.l1.output.current", unit: "A" },
  ],
  options: [
    { id: "l1-opt-1", labelKey: "physics.explore.l1.option.1", expect: { kind: "ratio", value: 0.5 } },
    { id: "l1-opt-2", labelKey: "physics.explore.l1.option.2", expect: { kind: "ratio", value: 1 } },
    { id: "l1-opt-3", labelKey: "physics.explore.l1.option.3", expect: { kind: "ratio", value: 2 } },
    { id: "l1-opt-4", labelKey: "physics.explore.l1.option.4", expect: { kind: "ratio", value: 4 } },
  ],
  circuits: {
    before: {
      arrangement: "single",
      bulbs: [{ quantityId: "l1-q-resistance", brightness: "normal" }],
      ammeterOutputId: "l1-out-current",
      batteryOutputId: "l1-out-voltage",
    },
    after: {
      arrangement: "single",
      bulbs: [{ quantityId: "l1-q-resistance", brightness: "bright" }],
      ammeterOutputId: "l1-out-current",
      batteryOutputId: "l1-out-voltage",
    },
  },
};

/** Lesson 2 explore: a second bulb joins in parallel. Plain JSON, keys only. */
export const EXPLORE_L2: ExploreData = {
  legendKey: "physics.explore.l2.legend",
  actionKey: "physics.explore.l2.action",
  summaryOutputId: "l2-out-bulb-power",
  quantities: [
    { id: "l2-q-voltage", value: 6, unit: "V" },
    { id: "l2-q-bulb-1", value: 15, unit: "\u03A9" },
    { id: "l2-q-bulb-2", value: 15, unit: "\u03A9" },
  ],
  outputs: [
    { id: "l2-out-bulb-voltage", labelKey: "physics.explore.l2.output.bulb-voltage", unit: "V" },
    { id: "l2-out-bulb-current", labelKey: "physics.explore.l2.output.bulb-current", unit: "A" },
    { id: "l2-out-bulb-power", labelKey: "physics.explore.l2.output.bulb-power", unit: "W" },
    { id: "l2-out-total-current", labelKey: "physics.explore.l2.output.total-current", unit: "A" },
  ],
  options: [
    { id: "l2-opt-1", labelKey: "physics.explore.l2.option.1", expect: { kind: "compare", relation: "less" } },
    { id: "l2-opt-2", labelKey: "physics.explore.l2.option.2", expect: { kind: "compare", relation: "same" } },
    { id: "l2-opt-3", labelKey: "physics.explore.l2.option.3", expect: { kind: "compare", relation: "greater" } },
  ],
  circuits: {
    before: {
      arrangement: "single",
      bulbs: [{ quantityId: "l2-q-bulb-1", brightness: "normal", nameKey: "physics.circuit.bulb-name.first" }],
      ammeterOutputId: null,
      batteryOutputId: "l2-out-bulb-voltage",
    },
    after: {
      arrangement: "parallel",
      bulbs: [
        { quantityId: "l2-q-bulb-1", brightness: "normal", nameKey: "physics.circuit.bulb-name.first" },
        { quantityId: "l2-q-bulb-2", brightness: "normal", nameKey: "physics.circuit.bulb-name.second" },
      ],
      ammeterOutputId: null,
      batteryOutputId: "l2-out-bulb-voltage",
    },
  },
};
