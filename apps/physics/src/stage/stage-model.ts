import type { AnswerState, Feedback } from "skeleton";
import { lightsOut } from "../circuit/lights-out";
import { KEYS } from "../keys";

export interface StageStatus {
  /** Catalogue key of the sentence that names the bulb state. */
  textKey: string;
  /** Catalogue key of the misconception name, set only while the bulbs flicker and a check matched. */
  causeNameKey: string | null;
}

/**
 * Status line of the Stage. The bulb state comes from `lightsOut`, so the line
 * and the bulbs always agree. Reads the Answer_State and the Feedback only.
 * It names no answer.
 */
export function stageStatus(answerState: AnswerState, feedback: Feedback | null): StageStatus {
  const look = lightsOut(answerState);
  switch (look) {
    case "dark":
      return {
        textKey: answerState === "revealed" ? KEYS.stage.status.revealed : KEYS.stage.status.dark,
        causeNameKey: null,
      };
    case "flicker":
      return { textKey: KEYS.stage.status.flicker, causeNameKey: feedback?.misconception?.nameKey ?? null };
    case "lit":
      return { textKey: KEYS.stage.status.lit, causeNameKey: null };
  }
}
