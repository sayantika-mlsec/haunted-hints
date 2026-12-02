import type { AnswerState } from "skeleton";

export type { AnswerState };

export type BulbState = "dark" | "flicker" | "lit";
export type Brightness = "normal" | "bright";
export type Arrangement = "single" | "series" | "parallel";
export type BulbLabel = { kind: "text"; text: string } | { kind: "unknown" };

export interface BulbModel {
  id: string;
  state: BulbState;
  brightness: Brightness;
  label: BulbLabel;
  /** Key of the visible name drawn above the label ('First bulb'), or absent for no name. */
  nameKey?: string;
}

export interface CircuitModel {
  arrangement: Arrangement;
  /** One to three bulbs. */
  bulbs: BulbModel[];
  ammeterText: string | null;
  /** Ready text for the battery voltage, or `null` for no label. */
  batteryLabel: string | null;
  /** Part of each bulb's React key. A new token restarts the bulb animation. */
  replayToken: string;
}
