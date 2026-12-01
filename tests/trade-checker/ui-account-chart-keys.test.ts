import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SIM_KEYS } from "../../apps/trade-checker/src/sim-keys";
import { TRADE_UI_KEYS } from "../../apps/trade-checker/src/trade-keys";

// Requirement 158: the catalogue keys of the Account_Panel and of the histogram bad-luck label.
// Each English entry is a plain string. Each Bengali entry is a needs-review entry with the same {name} placeholders, in
// Western digits. The keys sit in the two catalogues only: the key lists SIM_KEYS and TRADE_UI_KEYS are not changed.
const EXPECTED: Readonly<Record<string, { readonly en: string; readonly names: readonly string[] }>> = {
  "trade.histogram.bad-luck": { en: "Red: {streak} or more, in at least 1 run in 20", names: ["streak"] },
  "trade.account.title": { en: "Account over {trades} trades", names: ["trades"] },
  "trade.account.name": {
    en: "Line chart of the account value over {trades} trades, from {runs} simulated runs. The text below summarises the data.",
    names: ["runs", "trades"],
  },
  "trade.account.label.start": { en: "Start {amount}", names: ["amount"] },
  "trade.account.label.trade": { en: "trade {trade}", names: ["trade"] },
  "trade.account.label.middle": { en: "Typical {amount}", names: ["amount"] },
  "trade.account.legend-line": { en: "Line: the typical run (middle value)", names: [] },
  "trade.account.legend-band": { en: "Shaded: at least 90 in every 100 runs, at each trade", names: [] },
  "trade.account.summary-start": { en: "Start: {start}", names: ["start"] },
  "trade.account.summary-typical": { en: "Typical after {trades} trades: {middle}", names: ["middle", "trades"] },
  "trade.account.summary-range": { en: "At least 90 in 100 runs: {low} to {high}", names: ["high", "low"] },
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

describe("account chart keys (Requirement 158)", () => {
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

  it("gives English and Bengali the same {name} placeholders", () => {
    for (const key of KEYS) {
      expect(names(en[key] as string), key).toEqual(EXPECTED[key].names);
      expect(names(bn[key]?.text as string), key).toEqual(EXPECTED[key].names);
    }
  });

  it("uses Western digits only, holds no ui. key and no advice wording", () => {
    for (const key of KEYS) {
      expect(en[key] as string, key).not.toMatch(/[\u09E6-\u09EF]/);
      expect(bn[key]?.text as string, key).not.toMatch(/[\u09E6-\u09EF]/);
      expect(en[key] as string, key).not.toMatch(/\b(buy|sell|should|recommend|will|guarantee|predict|forecast)\b/i);
    }
    expect(Object.keys(en).filter((k) => k.startsWith("ui."))).toEqual([]);
    expect(Object.keys(bn).filter((k) => k.startsWith("ui."))).toEqual([]);
  });

  it("states the accessible name without a figure that learning mode hides", () => {
    // The name holds the trades per run and the run count, which are inputs, and no money value or percent.
    expect(en["trade.account.name"]).not.toMatch(/\{(middle|low|high)\}|%/);
    expect(names(en["trade.account.name"] as string)).toEqual(["runs", "trades"]);
  });

  it("adds no key to SIM_KEYS or TRADE_UI_KEYS, and the files have no byte-order mark", () => {
    const listed = new Set<string>([...SIM_KEYS, ...TRADE_UI_KEYS]);
    expect(KEYS.filter((key) => listed.has(key))).toEqual([]);
    for (const raw of [enRaw, bnRaw]) expect(raw.charCodeAt(0)).not.toBe(0xfeff);
  });
});
