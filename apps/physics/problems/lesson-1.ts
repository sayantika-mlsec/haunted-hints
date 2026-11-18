import type { LessonConfig } from "skeleton";
import { EXPLORE_L1 } from "./explore-data";
import { ASSUMPTION_KEYS } from "./keys";
import { OHM_1, SERIES_1 } from "./problems";

/** Lesson 1: Ohm's law and series. */
export const LESSON_1: LessonConfig = {
  id: "l1",
  predict: {
    keys: [
      ASSUMPTION_KEYS.idealBattery,
      ASSUMPTION_KEYS.constantResistance,
      "physics.l1.predict.1",
      "physics.l1.predict.2",
    ],
    data: EXPLORE_L1,
  },
  observe: {
    keys: [
      ASSUMPTION_KEYS.idealBattery,
      ASSUMPTION_KEYS.constantResistance,
      "physics.l1.observe.1",
    ],
    data: EXPLORE_L1,
  },
  explain: {
    keys: [
      "physics.l1.explain.1",
      "physics.l1.explain.2",
      "physics.l1.explain.3",
      "physics.l1.explain.4",
    ],
  },
  problems: [OHM_1, SERIES_1],
};
