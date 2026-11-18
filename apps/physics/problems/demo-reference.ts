/** Points at the check that the demo shows. */
export interface DemoMisconceptionRef {
  problemId: string;
  stepId: string;
  checkId: string;
  resistanceGivenIds: string[];
}

export const DEMO_MISCONCEPTION: DemoMisconceptionRef = {
  problemId: "parallel-1",
  stepId: "parallel-1-s1",
  checkId: "parallel-1-s1-m1",
  resistanceGivenIds: ["parallel-1-g2", "parallel-1-g3"],
};
