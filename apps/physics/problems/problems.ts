import { DEMO_BUDGET } from "skeleton";
import type { ProblemConfig } from "skeleton";
import { ASSUMPTION_KEYS } from "./keys";

const SHARED_ASSUMPTIONS = [ASSUMPTION_KEYS.idealBattery, ASSUMPTION_KEYS.constantResistance];

/** Ohm's law. */
export const OHM_1: ProblemConfig = {
  id: "ohm-1",
  problemType: "ohm",
  givens: [
    { id: "ohm-1-g1", labelKey: "physics.ohm-1-g1.label", value: 9, unit: "V" },
    { id: "ohm-1-g2", labelKey: "physics.ohm-1-g2.label", value: 1.5, unit: "A" },
    { id: "ohm-1-g3", labelKey: "physics.ohm-1-g3.label", value: 12, unit: "V" },
  ],
  assumptionKeys: [...SHARED_ASSUMPTIONS],
  budget: DEMO_BUDGET,
  steps: [
    {
      id: "ohm-1-s1",
      promptKey: "physics.ohm-1-s1.prompt",
      answer: { value: 6, unit: "\u03A9" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.ohm-1-s1.hint1",
      hint2Key: "physics.ohm-1-s1.hint2",
      hint3Key: "physics.ohm-1-s1.hint3",
      misconceptions: [
        {
          id: "ohm-1-s1-m1",
          wrongAnswer: 13.5,
          nameKey: "physics.ohm-1-s1-m1.name",
          reasonKey: "physics.ohm-1-s1-m1.reason",
        },
        {
          id: "ohm-1-s1-m2",
          wrongAnswer: 0.16666666666666666,
          nameKey: "physics.ohm-1-s1-m2.name",
          reasonKey: "physics.ohm-1-s1-m2.reason",
        },
      ],
      solutionKey: "physics.ohm-1-s1.solution",
    },
    {
      id: "ohm-1-s2",
      promptKey: "physics.ohm-1-s2.prompt",
      answer: { value: 2, unit: "A" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.ohm-1-s2.hint1",
      hint2Key: "physics.ohm-1-s2.hint2",
      hint3Key: "physics.ohm-1-s2.hint3",
      misconceptions: [
        {
          id: "ohm-1-s2-m1",
          wrongAnswer: 1.5,
          nameKey: "physics.ohm-1-s2-m1.name",
          reasonKey: "physics.ohm-1-s2-m1.reason",
        },
      ],
      solutionKey: "physics.ohm-1-s2.solution",
    },
  ],
};

/** Series circuit. */
export const SERIES_1: ProblemConfig = {
  id: "series-1",
  problemType: "series",
  givens: [
    { id: "series-1-g1", labelKey: "physics.series-1-g1.label", value: 12, unit: "V" },
    { id: "series-1-g2", labelKey: "physics.series-1-g2.label", value: 4, unit: "\u03A9" },
    { id: "series-1-g3", labelKey: "physics.series-1-g3.label", value: 8, unit: "\u03A9" },
  ],
  assumptionKeys: [...SHARED_ASSUMPTIONS],
  budget: DEMO_BUDGET,
  steps: [
    {
      id: "series-1-s1",
      promptKey: "physics.series-1-s1.prompt",
      answer: { value: 12, unit: "\u03A9" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.series-1-s1.hint1",
      hint2Key: "physics.series-1-s1.hint2",
      hint3Key: "physics.series-1-s1.hint3",
      misconceptions: [
        {
          id: "series-1-s1-m1",
          wrongAnswer: 2.6666666666666665,
          nameKey: "physics.series-1-s1-m1.name",
          reasonKey: "physics.series-1-s1-m1.reason",
        },
      ],
      solutionKey: "physics.series-1-s1.solution",
    },
    {
      id: "series-1-s2",
      promptKey: "physics.series-1-s2.prompt",
      answer: { value: 1, unit: "A" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.series-1-s2.hint1",
      hint2Key: "physics.series-1-s2.hint2",
      hint3Key: "physics.series-1-s2.hint3",
      misconceptions: [
        {
          id: "series-1-s2-m1",
          wrongAnswer: 3,
          nameKey: "physics.series-1-s2-m1.name",
          reasonKey: "physics.series-1-s2-m1.reason",
        },
      ],
      solutionKey: "physics.series-1-s2.solution",
    },
    {
      id: "series-1-s3",
      promptKey: "physics.series-1-s3.prompt",
      answer: { value: 8, unit: "V" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.series-1-s3.hint1",
      hint2Key: "physics.series-1-s3.hint2",
      hint3Key: "physics.series-1-s3.hint3",
      misconceptions: [
        {
          id: "series-1-s3-m1",
          wrongAnswer: 12,
          nameKey: "physics.series-1-s3-m1.name",
          reasonKey: "physics.series-1-s3-m1.reason",
        },
        {
          id: "series-1-s3-m2",
          wrongAnswer: 6,
          nameKey: "physics.series-1-s3-m2.name",
          reasonKey: "physics.series-1-s3-m2.reason",
        },
      ],
      solutionKey: "physics.series-1-s3.solution",
    },
  ],
};

/** Parallel circuit. */
export const PARALLEL_1: ProblemConfig = {
  id: "parallel-1",
  problemType: "parallel",
  givens: [
    { id: "parallel-1-g1", labelKey: "physics.parallel-1-g1.label", value: 12, unit: "V" },
    { id: "parallel-1-g2", labelKey: "physics.parallel-1-g2.label", value: 6, unit: "\u03A9" },
    { id: "parallel-1-g3", labelKey: "physics.parallel-1-g3.label", value: 12, unit: "\u03A9" },
  ],
  assumptionKeys: [...SHARED_ASSUMPTIONS],
  budget: DEMO_BUDGET,
  steps: [
    {
      id: "parallel-1-s1",
      promptKey: "physics.parallel-1-s1.prompt",
      answer: { value: 4, unit: "\u03A9" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.parallel-1-s1.hint1",
      hint2Key: "physics.parallel-1-s1.hint2",
      hint3Key: "physics.parallel-1-s1.hint3",
      misconceptions: [
        {
          id: "parallel-1-s1-m1",
          wrongAnswer: 18,
          nameKey: "physics.parallel-1-s1-m1.name",
          reasonKey: "physics.parallel-1-s1-m1.reason",
        },
        {
          id: "parallel-1-s1-m2",
          wrongAnswer: 0.25,
          nameKey: "physics.parallel-1-s1-m2.name",
          reasonKey: "physics.parallel-1-s1-m2.reason",
        },
      ],
      solutionKey: "physics.parallel-1-s1.solution",
    },
    {
      id: "parallel-1-s2",
      promptKey: "physics.parallel-1-s2.prompt",
      answer: { value: 3, unit: "A" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.parallel-1-s2.hint1",
      hint2Key: "physics.parallel-1-s2.hint2",
      hint3Key: "physics.parallel-1-s2.hint3",
      misconceptions: [
        {
          id: "parallel-1-s2-m1",
          wrongAnswer: 2,
          nameKey: "physics.parallel-1-s2-m1.name",
          reasonKey: "physics.parallel-1-s2-m1.reason",
        },
      ],
      solutionKey: "physics.parallel-1-s2.solution",
    },
    {
      id: "parallel-1-s3",
      promptKey: "physics.parallel-1-s3.prompt",
      answer: { value: 1, unit: "A" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.parallel-1-s3.hint1",
      hint2Key: "physics.parallel-1-s3.hint2",
      hint3Key: "physics.parallel-1-s3.hint3",
      misconceptions: [
        {
          id: "parallel-1-s3-m1",
          wrongAnswer: 3,
          nameKey: "physics.parallel-1-s3-m1.name",
          reasonKey: "physics.parallel-1-s3-m1.reason",
        },
      ],
      solutionKey: "physics.parallel-1-s3.solution",
    },
  ],
};

/** Power. */
export const POWER_1: ProblemConfig = {
  id: "power-1",
  problemType: "power",
  givens: [
    { id: "power-1-g1", labelKey: "physics.power-1-g1.label", value: 12, unit: "V" },
    { id: "power-1-g2", labelKey: "physics.power-1-g2.label", value: 0.5, unit: "A" },
    { id: "power-1-g3", labelKey: "physics.power-1-g3.label", value: 6, unit: "V" },
  ],
  assumptionKeys: [...SHARED_ASSUMPTIONS],
  budget: DEMO_BUDGET,
  steps: [
    {
      id: "power-1-s1",
      promptKey: "physics.power-1-s1.prompt",
      answer: { value: 6, unit: "W" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.power-1-s1.hint1",
      hint2Key: "physics.power-1-s1.hint2",
      hint3Key: "physics.power-1-s1.hint3",
      misconceptions: [
        {
          id: "power-1-s1-m1",
          wrongAnswer: 24,
          nameKey: "physics.power-1-s1-m1.name",
          reasonKey: "physics.power-1-s1-m1.reason",
        },
      ],
      solutionKey: "physics.power-1-s1.solution",
    },
    {
      id: "power-1-s2",
      promptKey: "physics.power-1-s2.prompt",
      answer: { value: 24, unit: "\u03A9" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.power-1-s2.hint1",
      hint2Key: "physics.power-1-s2.hint2",
      hint3Key: "physics.power-1-s2.hint3",
      misconceptions: [
        {
          id: "power-1-s2-m1",
          wrongAnswer: 6,
          nameKey: "physics.power-1-s2-m1.name",
          reasonKey: "physics.power-1-s2-m1.reason",
        },
      ],
      solutionKey: "physics.power-1-s2.solution",
    },
    {
      id: "power-1-s3",
      promptKey: "physics.power-1-s3.prompt",
      answer: { value: 1.5, unit: "W" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.power-1-s3.hint1",
      hint2Key: "physics.power-1-s3.hint2",
      hint3Key: "physics.power-1-s3.hint3",
      misconceptions: [
        {
          id: "power-1-s3-m1",
          wrongAnswer: 3,
          nameKey: "physics.power-1-s3-m1.name",
          reasonKey: "physics.power-1-s3-m1.reason",
        },
        {
          id: "power-1-s3-m2",
          wrongAnswer: 6,
          nameKey: "physics.power-1-s3-m2.name",
          reasonKey: "physics.power-1-s3-m2.reason",
        },
      ],
      solutionKey: "physics.power-1-s3.solution",
    },
  ],
};

/** Energy and cost: a house bulb on mains. */
export const ENERGY_1: ProblemConfig = {
  id: "energy-1",
  problemType: "energy",
  givens: [
    { id: "energy-1-g1", labelKey: "physics.energy-1-g1.label", value: 100, unit: "W" },
    { id: "energy-1-g2", labelKey: "physics.energy-1-g2.label", value: 5, unit: "h" },
    { id: "energy-1-g3", labelKey: "physics.energy-1-g3.label", value: 30, unit: null },
    { id: "energy-1-g4", labelKey: "physics.energy-1-g4.label", value: 8, unit: "\u20B9/kWh" },
  ],
  assumptionKeys: [ASSUMPTION_KEYS.energy1],
  budget: DEMO_BUDGET,
  steps: [
    {
      id: "energy-1-s1",
      promptKey: "physics.energy-1-s1.prompt",
      answer: { value: 0.5, unit: "kWh" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.energy-1-s1.hint1",
      hint2Key: "physics.energy-1-s1.hint2",
      hint3Key: "physics.energy-1-s1.hint3",
      misconceptions: [
        {
          id: "energy-1-s1-m1",
          wrongAnswer: 500,
          nameKey: "physics.energy-1-s1-m1.name",
          reasonKey: "physics.energy-1-s1-m1.reason",
        },
        {
          id: "energy-1-s1-m2",
          wrongAnswer: 20,
          nameKey: "physics.energy-1-s1-m2.name",
          reasonKey: "physics.energy-1-s1-m2.reason",
        },
      ],
      solutionKey: "physics.energy-1-s1.solution",
    },
    {
      id: "energy-1-s2",
      promptKey: "physics.energy-1-s2.prompt",
      answer: { value: 15, unit: "kWh" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.energy-1-s2.hint1",
      hint2Key: "physics.energy-1-s2.hint2",
      hint3Key: "physics.energy-1-s2.hint3",
      misconceptions: [
        {
          id: "energy-1-s2-m1",
          wrongAnswer: 30.5,
          nameKey: "physics.energy-1-s2-m1.name",
          reasonKey: "physics.energy-1-s2-m1.reason",
        },
      ],
      solutionKey: "physics.energy-1-s2.solution",
    },
    {
      id: "energy-1-s3",
      promptKey: "physics.energy-1-s3.prompt",
      answer: { value: 120, unit: "\u20B9" },
      tolerance: { kind: "absolute", value: 0.01 },
      hint1Key: "physics.energy-1-s3.hint1",
      hint2Key: "physics.energy-1-s3.hint2",
      hint3Key: "physics.energy-1-s3.hint3",
      misconceptions: [
        {
          id: "energy-1-s3-m1",
          wrongAnswer: 23,
          nameKey: "physics.energy-1-s3-m1.name",
          reasonKey: "physics.energy-1-s3-m1.reason",
        },
        {
          id: "energy-1-s3-m2",
          wrongAnswer: 1.875,
          nameKey: "physics.energy-1-s3-m2.name",
          reasonKey: "physics.energy-1-s3-m2.reason",
        },
      ],
      solutionKey: "physics.energy-1-s3.solution",
    },
  ],
};/** The Problem list, in Lesson order. */
export const PROBLEMS: ProblemConfig[] = [OHM_1, SERIES_1, PARALLEL_1, POWER_1, ENERGY_1];
