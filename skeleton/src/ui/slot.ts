import type { ReactNode } from "react";
import type { State } from "../types";

export interface SlotContext {
  state: State;
  /** Phase_Content keys. Empty on the Completed_Screen. */
  keys: readonly string[];
  /** PhaseContent.data, same reference. undefined when absent. */
  data: unknown;
}

export type SlotContent = ReactNode | ((context: SlotContext) => ReactNode);

export function resolveSlot(slot: SlotContent, context: SlotContext): ReactNode {
  return typeof slot === "function" ? slot(context) : slot;
}
