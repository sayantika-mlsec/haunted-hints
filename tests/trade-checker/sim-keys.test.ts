import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { mergeCatalogues, sharedCatalogues } from "skeleton";
import type { Catalogue, Catalogues, Language } from "skeleton";
import { COST_KEYS } from "../../apps/trade-checker/src/keys";
import { SIM_KEYS, simRuleKey } from "../../apps/trade-checker/src/sim-keys";
import { TRADE_UI_KEYS } from "../../apps/trade-checker/src/trade-keys";

const LANGUAGES: Language[] = ["en", "bn"];
const BENGALI_DIGIT = /[\u09E6-\u09EF]/;

function load(name: string): Catalogue {
  const url = new URL(`../../apps/trade-checker/i18n/${name}.json`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), "utf8")) as Catalogue;
}

const TRADE: Catalogues = { en: load("en"), bn: load("bn") };

function entryText(language: Language, key: string): string {
  const entry = TRADE[language][key];
  if (entry === undefined) throw new Error(`missing ${language} ${key}`);
  return typeof entry === "string" ? entry : entry.text;
}

function placeholders(text: string): string[] {
  const names = new Set<string>();
  for (const match of text.matchAll(/\{([^{}]*)\}/g)) names.add(match[1] ?? "");
  return [...names].sort();
}

// Requirement 10.3: the placeholders of each key. A key not listed has none.
const EXPECTED: Record<string, string[]> = {
  "trade.sim.rule.trades-invalid": ["max"],
  "trade.sim.result.median": ["streak"],
  "trade.sim.result.high": ["streak"],
  "trade.sim.result.longest": ["streak"],
  "trade.sim.result.chance": ["length", "share"],
  "trade.sim.result.loss": ["amount", "percent", "streak"],
  "trade.sim.runs-note": ["runs"],
};

describe("SIM_KEYS", () => {
  it("holds 17 distinct keys", () => {
    expect(SIM_KEYS.length).toBe(17);
    expect(new Set(SIM_KEYS).size).toBe(17);
  });

  it("starts every key with trade. and uses no reserved prefix", () => {
    for (const key of SIM_KEYS) {
      expect(key.startsWith("trade.")).toBe(true);
      for (const bad of ["engine.", "ui.", "trade.rule.", "trade.run."]) {
        expect(key.startsWith(bad)).toBe(false);
      }
    }
  });

  it("shares no key with TRADE_UI_KEYS or COST_KEYS", () => {
    const other = new Set<string>([...TRADE_UI_KEYS, ...COST_KEYS]);
    expect(SIM_KEYS.filter((k) => other.has(k))).toEqual([]);
  });

  it("has every key, non-empty, in both catalogues", () => {
    const problems: string[] = [];
    for (const language of LANGUAGES) {
      for (const key of SIM_KEYS) {
        if (!Object.prototype.hasOwnProperty.call(TRADE[language], key)) {
          problems.push(`${language}: ${key} missing`);
        } else if (!/\S/.test(entryText(language, key))) {
          problems.push(`${language}: ${key} empty`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("marks every Bengali entry needs-review and every English entry plain", () => {
    for (const key of SIM_KEYS) {
      const bn = TRADE.bn[key];
      expect(typeof bn === "object" && bn !== null ? bn.review : undefined).toBe("needs-review");
      expect(typeof TRADE.en[key]).toBe("string");
    }
  });

  it("holds the Requirement 10.3 placeholder sets in both languages", () => {
    for (const language of LANGUAGES) {
      for (const key of SIM_KEYS) {
        expect(placeholders(entryText(language, key)), `${language} ${key}`).toEqual(
          EXPECTED[key] ?? [],
        );
      }
    }
  });

  it("matches the placeholder sets between English and Bengali", () => {
    for (const key of SIM_KEYS) {
      expect(placeholders(entryText("bn", key))).toEqual(placeholders(entryText("en", key)));
    }
  });

  it("uses Western digits only", () => {
    for (const language of LANGUAGES) {
      for (const key of SIM_KEYS) {
        expect(BENGALI_DIGIT.test(entryText(language, key)), `${language} ${key}`).toBe(false);
      }
    }
  });

  it("maps each simulator rule code to its key", () => {
    expect(simRuleKey("sim:trades-invalid")).toBe("trade.sim.rule.trades-invalid");
    expect(simRuleKey("sim:streak-invalid")).toBe("trade.sim.rule.streak-invalid");
    expect(SIM_KEYS).toContain(simRuleKey("sim:trades-invalid"));
    expect(SIM_KEYS).toContain(simRuleKey("sim:streak-invalid"));
  });

  it("merges with the shared catalogue without a key-collision", () => {
    const merged = mergeCatalogues([sharedCatalogues, TRADE]);
    expect(merged.ok).toBe(true);
    if (!merged.ok) expect(merged.errors).toEqual([]);
  });
});
