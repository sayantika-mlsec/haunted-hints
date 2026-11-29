import { DEMO_BUDGET } from "skeleton";
import type { ProblemConfig } from "skeleton";

/**
 * DRAFT. Heating effect of a current (Joule's law), Class 10.
 * Not wired into apps/physics. Strings live in en.json and bn.json next to this file.
 * Bengali strings are marked needs-review.
 */
export const HEAT_1: ProblemConfig = {
  id: "heat-1",
  problemType: "heating",
  givens: [
    { id: "heat-1-g1", labelKey: "physics.heat-1-g1.label", value: 2, unit: "A" },
    { id: "heat-1-g2", labelKey: "physics.heat-1-g2.label", value: 20, unit: "\u03A9" },
    { id: "heat-1-g3", labelKey: "physics.heat-1-g3.label", value: 5, unit: "min" },
  ],
  assumptionKeys: [
    "physics.heat-1-assumption.ideal-battery",
    "physics.heat-1-assumption.constant-resistance",
    "physics.heat-1-assumption.all-heat",
  ],
  budget: DEMO_BUDGET,
  steps: [
    {
      // t = 5 min x 60 = 300 s
      id: "heat-1-s1",
      promptKey: "physics.heat-1-s1.prompt",
      answer: { value: 300, unit: "s" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.heat-1-s1.hint1",
      hint2Key: "physics.heat-1-s1.hint2",
      hint3Key: "physics.heat-1-s1.hint3",
      misconceptions: [
        {
          // minutes left unconverted: 5
          id: "heat-1-s1-m1",
          wrongAnswer: 5,
          nameKey: "physics.heat-1-s1-m1.name",
          reasonKey: "physics.heat-1-s1-m1.reason",
        },
        {
          // divided by 60 instead of multiplying: 5 / 60
          id: "heat-1-s1-m2",
          wrongAnswer: 5 / 60,
          nameKey: "physics.heat-1-s1-m2.name",
          reasonKey: "physics.heat-1-s1-m2.reason",
        },
      ],
      solutionKey: "physics.heat-1-s1.solution",
    },
    {
      // P = I x I x R = 2 x 2 x 20 = 80 W
      id: "heat-1-s2",
      promptKey: "physics.heat-1-s2.prompt",
      answer: { value: 80, unit: "W" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.heat-1-s2.hint1",
      hint2Key: "physics.heat-1-s2.hint2",
      hint3Key: "physics.heat-1-s2.hint3",
      misconceptions: [
        {
          // current not squared: 2 x 20
          id: "heat-1-s2-m1",
          wrongAnswer: 40,
          nameKey: "physics.heat-1-s2-m1.name",
          reasonKey: "physics.heat-1-s2-m1.reason",
        },
        {
          // whole product squared: (2 x 20) x (2 x 20)
          id: "heat-1-s2-m2",
          wrongAnswer: 1600,
          nameKey: "physics.heat-1-s2-m2.name",
          reasonKey: "physics.heat-1-s2-m2.reason",
        },
      ],
      solutionKey: "physics.heat-1-s2.solution",
    },
    {
      // H = P x t = 80 x 300 = 24000 J
      id: "heat-1-s3",
      promptKey: "physics.heat-1-s3.prompt",
      answer: { value: 24000, unit: "J" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.heat-1-s3.hint1",
      hint2Key: "physics.heat-1-s3.hint2",
      hint3Key: "physics.heat-1-s3.hint3",
      misconceptions: [
        {
          // time left in minutes: 80 x 5
          id: "heat-1-s3-m1",
          wrongAnswer: 400,
          nameKey: "physics.heat-1-s3-m1.name",
          reasonKey: "physics.heat-1-s3-m1.reason",
        },
        {
          // divided power by time: 80 / 300
          id: "heat-1-s3-m2",
          wrongAnswer: 80 / 300,
          nameKey: "physics.heat-1-s3-m2.name",
          reasonKey: "physics.heat-1-s3-m2.reason",
        },
      ],
      solutionKey: "physics.heat-1-s3.solution",
    },
  ],
};
