// Key names only. The texts come from the catalogues.

export const SIM_KEYS: readonly string[] = [
  "trade.app.section.simulator",
  "trade.sim.intro",
  "trade.sim.field.trades",
  "trade.sim.field.streak",
  "trade.sim.run-again",
  "trade.sim.prompt",
  "trade.sim.rule.trades-invalid",
  "trade.sim.rule.streak-invalid",
  "trade.sim.result.median",
  "trade.sim.result.high",
  "trade.sim.result.longest",
  "trade.sim.result.chance",
  "trade.sim.result.loss",
  "trade.sim.runs-note",
  "trade.sim.assumption-independent",
  "trade.sim.assumption-fixed-size",
  "trade.sim.assumption-win-rate-step",
];

export type SimRuleCode = "sim:trades-invalid" | "sim:streak-invalid";

export function simRuleKey(code: SimRuleCode): string {
  return code === "sim:trades-invalid"
    ? "trade.sim.rule.trades-invalid"
    : "trade.sim.rule.streak-invalid";
}
