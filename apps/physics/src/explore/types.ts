import type { LessonId } from "../start-hash";

export type ExpectRelation =
  | { kind: "ratio"; value: number }
  | { kind: "compare"; relation: "less" | "same" | "greater" };

export interface ExploreQuantity {
  id: string;
  value: number;
  unit: string;
}

export interface ExploreOption {
  id: string;
  labelKey: string;
  expect: ExpectRelation;
}

export interface ExploreOutput {
  id: string;
  labelKey: string;
  unit: string;
}

export interface ExploreBulb {
  quantityId: string;
  brightness: "normal" | "bright";
  /** Key of the visible bulb name drawn above the resistance, when the lesson text names the bulb. */
  nameKey?: string;
}

export interface ExploreCircuit {
  arrangement: "single" | "parallel";
  bulbs: ExploreBulb[];
  ammeterOutputId: string | null;
  /** Output whose value is drawn as the battery voltage label. */
  batteryOutputId: string;
}

export interface ExploreData {
  quantities: ExploreQuantity[];
  options: ExploreOption[];
  legendKey: string;
  actionKey: string;
  outputs: ExploreOutput[];
  summaryOutputId: string;
  circuits: { before: ExploreCircuit; after: ExploreCircuit };
}

export interface ExploreIds {
  quantityIds: readonly string[];
  outputIds: readonly string[];
  summaryOutputId: string;
}

/** Fixed battery output id per slot. */
export const BATTERY_OUTPUT_ID: Record<LessonId, string> = {
  l1: "l1-out-voltage",
  l2: "l2-out-bulb-voltage",
};

/** Fixed quantity and output ids that the explore formulas read, per slot. */
export const EXPLORE_IDS: Record<LessonId, ExploreIds> = {
  l1: {
    quantityIds: ["l1-q-voltage", "l1-q-resistance"],
    outputIds: ["l1-out-voltage", "l1-out-current"],
    summaryOutputId: "l1-out-current",
  },
  l2: {
    quantityIds: ["l2-q-voltage", "l2-q-bulb-1", "l2-q-bulb-2"],
    outputIds: ["l2-out-bulb-voltage", "l2-out-bulb-current", "l2-out-bulb-power", "l2-out-total-current"],
    summaryOutputId: "l2-out-bulb-power",
  },
};
