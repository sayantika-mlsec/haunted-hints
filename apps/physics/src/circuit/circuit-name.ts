import { KEYS } from "../keys";
import type { CircuitModel } from "./types";

/**
 * The accessible name of the circuit drawing: the circuit name, then for each
 * bulb its word or ordinal, its label, its state and (when lit) its
 * brightness, then the ammeter word and text when there is one.
 */
export function circuitAccessibleName(model: CircuitModel, t: (key: string) => string): string {
  const count = model.bulbs.length;
  if (count > KEYS.circuit.ordinal.length) {
    throw new Error("circuitAccessibleName: at most 3 bulbs, got " + String(count));
  }
  const parts: string[] = [t(KEYS.circuit.name[model.arrangement])];
  model.bulbs.forEach((bulb, index) => {
    const wordKey = count === 1 ? KEYS.circuit.bulb : KEYS.circuit.ordinal[index];
    if (wordKey === undefined) throw new Error("circuitAccessibleName: no ordinal for bulb " + String(index));
    parts.push(t(wordKey));
    parts.push(bulb.label.kind === "text" ? bulb.label.text : t(KEYS.circuit.unknownValue));
    parts.push(t(KEYS.circuit.state[bulb.state]));
    if (bulb.state === "lit") parts.push(t(KEYS.circuit.brightness[bulb.brightness]));
  });
  if (model.ammeterText !== null) {
    parts.push(t(KEYS.circuit.ammeter));
    parts.push(model.ammeterText);
  }
  return parts.join(" ");
}
