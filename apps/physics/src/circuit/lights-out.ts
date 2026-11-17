import type { AnswerState } from "skeleton";
import type { BulbState } from "./types";

/** Maps the Answer_State of a Step to the look of the bulb. Total, no default branch. */
export function lightsOut(answerState: AnswerState): BulbState {
  switch (answerState) {
    case "pending":
      return "dark";
    case "wrong":
      return "flicker";
    case "correct":
      return "lit";
    case "revealed":
      return "dark";
  }
}
