import type { LessonConfig } from "skeleton";
import { EXPLORE_L2 } from "./explore-data";
import { ASSUMPTION_KEYS } from "./keys";
import { ENERGY_1, PARALLEL_1, POWER_1 } from "./problems";

/** Lesson 2: parallel, power and energy. */
export const LESSON_2: LessonConfig = {
  id: "l2",
  predict: {
    keys: [
      ASSUMPTION_KEYS.idealBattery,
      ASSUMPTION_KEYS.constantResistance,
      "physics.l2.predict.1",
      "physics.l2.predict.2",
    ],
    data: EXPLORE_L2,
  },
  observe: {
    keys: [
      ASSUMPTION_KEYS.idealBattery,
      ASSUMPTION_KEYS.constantResistance,
      "physics.l2.observe.1",
    ],
    data: EXPLORE_L2,
  },
  explain: {
    keys: [
      "physics.l2.explain.1",
      "physics.l2.explain.2",
      "physics.l2.explain.3",
      "physics.l2.explain.4",
      "physics.l2.explain.5",
    ],
  },
  problems: [PARALLEL_1, POWER_1, ENERGY_1],
};
