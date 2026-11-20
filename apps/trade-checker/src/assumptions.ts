import { RATE_ENTRIES } from "../fees/rates";

// keys.ts builds assumptionKey from this prefix. Keeping it here avoids an import cycle.
export const ASSUMPTION_KEY_PREFIX = "trade.assumption.";

function assumptionKey(id: string): string {
  return ASSUMPTION_KEY_PREFIX + id;
}

export const RULE_ASSUMPTION_IDS = [
  "us-sec-fee-rounding",
  "us-finra-fee-rounding",
  "india-etf-dp-no-discount",
] as const;

export type AssumptionItem =
  | {
      readonly kind: "rate";
      readonly id: string;
      readonly status: "partly-confirmed" | "assumed";
      readonly key: string;
    }
  | { readonly kind: "rule"; readonly id: string; readonly key: string };

function rateItems(): AssumptionItem[] {
  const items: AssumptionItem[] = [];
  for (const entry of RATE_ENTRIES) {
    if (entry.status !== "confirmed") {
      items.push({ kind: "rate", id: entry.id, status: entry.status, key: assumptionKey(entry.id) });
    }
  }
  return items;
}

function ruleItems(): AssumptionItem[] {
  return RULE_ASSUMPTION_IDS.map((id) => ({ kind: "rule", id, key: assumptionKey(id) }));
}

// Every rate that is not confirmed, in file order, then the three rule ids.
export const ASSUMPTIONS: readonly AssumptionItem[] = [...rateItems(), ...ruleItems()];
