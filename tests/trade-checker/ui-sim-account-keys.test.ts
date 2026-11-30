import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SIM_KEYS } from "../../apps/trade-checker/src/sim-keys";
import { TRADE_UI_KEYS } from "../../apps/trade-checker/src/trade-keys";

// Task 13.2, Requirement 158: the catalogue keys of the drop tiles, the Risk per trade row and the zero-account sentence.
// Each English entry is a plain string. Each Bengali entry is a needs-review entry with the same {name} placeholders, in
// Western digits. The keys sit in the two catalogues only: the key lists SIM_KEYS and TRADE_UI_KEYS are not changed.
const EXPECTED: Readonly<Record<string, { readonly en: string; readonly names: readonly string[] }>> = {
  "trade.sim.stage.risk-per-trade": { en: "Risk per trade", names: [] },
  "trade.sim.risk-per-trade": { en: "{percent}% of account, costs included", names: ["percent"] },
  "trade.sim.zero-account": { en: "In this simulation, an account that reaches zero stops there.", names: [] },
  "trade.sim.tile.drop-typical.title": { en: "Typical deepest drop", names: [] },
  "trade.sim.tile.drop-typical.note": {
    en: "At least half of the runs fell no further than this, measured from a high point.",
    names: [],
  },
  "trade.sim.tile.drop-bad.title": { en: "Bad-luck drop", names: [] },
  "trade.sim.tile.drop-bad.note": { en: "At least 95 in every 100 runs fell no further than this.", names: [] },
};
const KEYS = Object.keys(EXPECTED);

function path(name: string): string {
  return fileURLToPath(new URL("../../apps/trade-checker/i18n/" + name, import.meta.url));
}
const enRaw = readFileSync(path("en.json"), "utf8");
const bnRaw = readFileSync(path("bn.json"), "utf8");
const en = JSON.parse(enRaw) as Record<string, unknown>;
const bn = JSON.parse(bnRaw) as Record<string, { text?: unknown; review?: unknown } | undefined>;

const names = (value: string): string[] => Array.from(new Set(Array.from(value.matchAll(/\{([^{}]+)\}/g), (m) => m[1] ?? ""))).sort();

describe("account figure keys (Requirement 158)", () => {
  it("holds each key in English as the plain string of the requirement", () => {
    for (const key of KEYS) expect(en[key], key).toBe(EXPECTED[key].en);
  });

  it("holds each key in Bengali as a needs-review entry with text", () => {
    for (const key of KEYS) {
      const entry = bn[key];
      expect(typeof entry?.text, key).toBe("string");
      expect((entry?.text as string).length, key).toBeGreaterThan(0);
      expect(entry?.review, key).toBe("needs-review");
    }
  });

  it("gives English and Bengali the same {name} placeholders, and the label key none", () => {
    for (const key of KEYS) {
      expect(names(en[key] as string), key).toEqual(EXPECTED[key].names);
      expect(names(bn[key]?.text as string), key).toEqual(EXPECTED[key].names);
    }
    expect(en["trade.sim.stage.risk-per-trade"]).not.toContain("{");
  });

  it("uses Western digits only and holds no ui. key", () => {
    for (const key of KEYS) {
      expect(en[key] as string, key).not.toMatch(/[\u09E6-\u09EF]/);
      expect(bn[key]?.text as string, key).not.toMatch(/[\u09E6-\u09EF]/);
    }
    expect(Object.keys(en).filter((k) => k.startsWith("ui."))).toEqual([]);
    expect(Object.keys(bn).filter((k) => k.startsWith("ui."))).toEqual([]);
  });

  it("keeps the Risk label key beside the loss size key, apart from the value key", () => {
    const order = Object.keys(en);
    expect(order.indexOf("trade.sim.stage.risk-per-trade")).toBe(order.indexOf("trade.sim.stage.loss-size") + 1);
    expect(en["trade.sim.stage.risk-per-trade"]).not.toBe(en["trade.sim.risk-per-trade"]);
  });

  it("adds no key to SIM_KEYS or TRADE_UI_KEYS, and has no byte-order mark", () => {
    const listed = new Set<string>([...SIM_KEYS, ...TRADE_UI_KEYS]);
    expect(KEYS.filter((key) => listed.has(key))).toEqual([]);
    for (const raw of [enRaw, bnRaw]) expect(raw.charCodeAt(0)).not.toBe(0xfeff);
  });
});
