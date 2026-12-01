import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

type Entry = string | { text: string; review?: string };

function load(name: string): Record<string, Entry> {
  const path = new URL(`../../apps/trade-checker/i18n/${name}.json`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(path), "utf8")) as Record<string, Entry>;
}

const en = load("en");
const bn = load("bn");
const textOf = (entry: Entry): string => (typeof entry === "string" ? entry : entry.text);
const names = (text: string): string[] => (text.match(/\{[a-z-]+\}/g) ?? []).sort();

// The 17 entries that held the old word for profit, each now using "লাভ".
const KEYS = [
  "trade.scope-note",
  "trade.output.gross-target-profit",
  "trade.output.net-target-profit",
  "trade.break-even-win-rate.unreachable",
  "trade.warning.cost-of-target-profit",
  "trade.threshold.cost-of-target-profit",
  "trade.warning.which-exit",
  "trade.verdict.name.cost-of-target-profit",
  "trade.learn.predict",
  "trade.learn.net-target-profit.prompt",
  "trade.learn.net-target-profit.hint1",
  "trade.learn.net-target-profit.hint2",
  "trade.learn.net-target-profit.misc.forgot-costs.name",
  "trade.learn.template.net-target-profit.hint3",
  "trade.learn.template.net-target-profit.solution",
  "trade.learn.template.net-target-profit.misc.forgot-costs.reason",
  "trade.learn.break-even.prompt",
];

describe("the Bengali word for profit", () => {
  it("leaves the old word nowhere in the Trade Bengali text", () => {
    const old = "\u09ae\u09c1\u09a8\u09be\u09ab\u09be";
    expect(Object.values(bn).filter((entry) => textOf(entry).includes(old))).toEqual([]);
  });

  it("uses the new word in each of the 17 entries and keeps the review flag", () => {
    expect(KEYS).toHaveLength(17);
    for (const key of KEYS) {
      const entry = bn[key];
      expect(entry, key).toBeDefined();
      expect(textOf(entry!), key).toContain("\u09b2\u09be\u09ad");
      expect((entry as { review?: string }).review, key).toBe("needs-review");
    }
  });

  it("keeps the same placeholder set as the English entry", () => {
    for (const key of KEYS) expect(names(textOf(bn[key]!)), key).toEqual(names(textOf(en[key]!)));
  });
});
