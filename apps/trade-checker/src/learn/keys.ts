// Key names only. The texts come from the catalogues.
export type StepId = "shares" | "price-risk" | "net-target-profit" | "break-even";

export const STEP_IDS: readonly StepId[] = ["shares", "price-risk", "net-target-profit", "break-even"];

export const GIVEN_IDS = ["account", "buy-price", "stop", "target", "shares"] as const;

/** The givens that belong to one step only. */
export const STEP_GIVEN_IDS = ["cost-at-target", "sell-rate", "sell-flat-cost", "buy-side-cost", "risk-per-trade"] as const;
export const LEARN_START_KEY = "trade.learn.start";
export const LEARN_LEAVE_KEY = "trade.learn.leave";
export const LEARN_HIDDEN_KEY = "trade.learn.hidden";
export const LEARN_UNAVAILABLE_KEY = "trade.learn.unavailable";

export const LEARN_PHASE_KEYS = {
  predict: "trade.learn.predict",
  observe: "trade.learn.observe",
  explain: "trade.learn.explain",
} as const;

/** The misconception ids of each step, as listed in the design. */
export const MISC_IDS: Readonly<Record<StepId, readonly string[]>> = {
  shares: ["forgot-afford-limit", "forgot-risk-limit"],
  "price-risk": ["one-share-only", "costs-in-1r"],
  "net-target-profit": ["forgot-costs", "forgot-sell-side"],
  "break-even": ["forgot-sell-side", "costed-on-buy-price"],
};

export function promptKey(step: StepId): string {
  return `trade.learn.${step}.prompt`;
}

export function hintKey(step: StepId, level: 1 | 2): string {
  return `trade.learn.${step}.hint${level}`;
}

export function miscNameKey(step: StepId, id: string): string {
  return `trade.learn.${step}.misc.${id}.name`;
}

export function givenKey(id: string): string {
  return `trade.learn.given.${id}`;
}

export function templateKey(step: StepId, part: string): string {
  return `trade.learn.template.${step}.${part}`;
}

/** The text pieces that the break-even templates join in. The code leaves a piece out when its amount shows as zero. */
export const BREAK_EVEN_PART_IDS = ["hint3-rate", "solution-sale-rate", "solution-sale-plain", "buy-side"] as const;
export function partKey(id: string): string {
  return `trade.learn.part.break-even.${id}`;
}
export function runKey(step: StepId, part: string): string {
  return `trade.run.${step}.${part}`;
}

function templateParts(step: StepId): readonly string[] {
  return ["hint3", "solution", ...MISC_IDS[step].map((id) => `misc.${id}.reason`)];
}

/** Every learn key except the run keys. */
export const LEARN_STATIC_KEYS: readonly string[] = [
  LEARN_START_KEY,
  LEARN_LEAVE_KEY,
  LEARN_HIDDEN_KEY,
  LEARN_UNAVAILABLE_KEY,
  ...Object.values(LEARN_PHASE_KEYS),
  ...GIVEN_IDS.map(givenKey),
  ...STEP_GIVEN_IDS.map(givenKey),
  ...BREAK_EVEN_PART_IDS.map(partKey),
  ...STEP_IDS.flatMap((step) => [
    promptKey(step),
    hintKey(step, 1),
    hintKey(step, 2),
    ...MISC_IDS[step].map((id) => miscNameKey(step, id)),
    ...templateParts(step).map((part) => templateKey(step, part)),
  ]),
];
