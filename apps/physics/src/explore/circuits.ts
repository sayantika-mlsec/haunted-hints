import { displayNumber } from "skeleton";
import type { DecimalsFor } from "skeleton/react";
import type { BulbModel, CircuitModel } from "../circuit/types";
import type { ExploreData } from "./types";
import type { ExploreValues } from "./compute";

export type ExploreSide = "before" | "after";

/**
 * Circuit model of one side (before or after) of an explore step. Every bulb is `lit`.
 * The model depends only on the data, the computed values and the side, never on an Answer_State.
 */
export function exploreCircuitModel(input: {
  data: ExploreData;
  values: ExploreValues;
  side: ExploreSide;
  decimalsFor: DecimalsFor;
}): CircuitModel {
  const { data, values, side, decimalsFor } = input;
  const circuit = data.circuits[side];
  if (circuit.bulbs.length < 1 || circuit.bulbs.length > 3) {
    throw new Error(`exploreCircuitModel: ${side} circuit has ${circuit.bulbs.length} bulbs, expected 1 to 3`);
  }

  const bulbs: BulbModel[] = circuit.bulbs.map((bulb) => {
    const quantity = data.quantities.find((q) => q.id === bulb.quantityId);
    if (quantity === undefined) {
      throw new Error(`exploreCircuitModel: quantity ${bulb.quantityId} is missing`);
    }
    const model: BulbModel = {
      id: quantity.id,
      state: "lit",
      brightness: bulb.brightness,
      label: { kind: "text", text: `${displayNumber(quantity.value, decimalsFor(quantity.id))} ${quantity.unit}` },
    };
    if (bulb.nameKey !== undefined) model.nameKey = bulb.nameKey;
    return model;
  });

  let ammeterText: string | null = null;
  if (circuit.ammeterOutputId !== null) {
    const outputId = circuit.ammeterOutputId;
    const output = data.outputs.find((o) => o.id === outputId);
    const pair = Object.prototype.hasOwnProperty.call(values, outputId) ? values[outputId] : undefined;
    if (output === undefined || pair === undefined) {
      throw new Error(`exploreCircuitModel: output ${outputId} is missing`);
    }
    ammeterText = `${displayNumber(pair[side], decimalsFor(output.id))} ${output.unit}`;
  }

  const batteryId = circuit.batteryOutputId;
  const batteryOutput = data.outputs.find((o) => o.id === batteryId);
  const batteryPair = Object.prototype.hasOwnProperty.call(values, batteryId) ? values[batteryId] : undefined;
  if (batteryOutput === undefined || batteryPair === undefined) {
    throw new Error(`exploreCircuitModel: output ${batteryId} is missing`);
  }
  const batteryLabel = `${displayNumber(batteryPair[side], decimalsFor(batteryId))} ${batteryOutput.unit}`;

  return { arrangement: circuit.arrangement, bulbs, ammeterText, batteryLabel, replayToken: "static" };
}
