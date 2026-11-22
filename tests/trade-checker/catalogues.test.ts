import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkParity, mergeCatalogues, needsReviewKeys, sharedCatalogues } from "skeleton";
import type { Catalogue, Catalogues, Language } from "skeleton";
import { COST_KEYS, SCOPE_NOTE_KEY } from "../../apps/trade-checker/src/keys";
import { TRADE_UI_KEYS } from "../../apps/trade-checker/src/trade-keys";

const LANGUAGES: Language[] = ["en", "bn"];
const BENGALI_DIGIT = /[\u09E6-\u09EF]/;

function load(name: string): Catalogue {
  const url = new URL(`../../apps/trade-checker/i18n/${name}.json`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), "utf8")) as Catalogue;
}

const TRADE: Catalogues = { en: load("en"), bn: load("bn") };
const REQUIRED: string[] = [...COST_KEYS, ...TRADE_UI_KEYS];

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

describe("trade checker catalogues", () => {
  it("passes checkParity with an empty error list", () => {
    const result = checkParity(TRADE);
    expect(result.errors).toEqual([]);
    expect(result.status).toBe("ok");
    expect(result.onlyInEn).toEqual([]);
    expect(result.onlyInBn).toEqual([]);
  });

  it("has every COST_KEYS and TRADE_UI_KEYS key, non-empty, in both files", () => {
    expect(REQUIRED.length).toBeGreaterThan(0);
    const problems: string[] = [];
    for (const language of LANGUAGES) {
      for (const key of REQUIRED) {
        if (!Object.prototype.hasOwnProperty.call(TRADE[language], key)) {
          problems.push(`${language}: ${key} missing`);
        } else if (!/\S/.test(entryText(language, key))) {
          problems.push(`${language}: ${key} empty`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("holds no engine. or ui. key", () => {
    for (const language of LANGUAGES) {
      const reserved = Object.keys(TRADE[language]).filter(
        (k) => k.startsWith("engine.") || k.startsWith("ui."),
      );
      expect(reserved).toEqual([]);
    }
  });

  it("merges with the shared catalogue without a key-collision", () => {
    const merged = mergeCatalogues([sharedCatalogues, TRADE]);
    expect(merged.ok).toBe(true);
    if (!merged.ok) expect(merged.errors).toEqual([]);
  });

  it("lists every Bengali entry in needsReviewKeys", () => {
    const listed = needsReviewKeys(TRADE, "bn");
    expect(listed).toEqual(Object.keys(TRADE.bn).sort());
    expect(listed.length).toBeGreaterThan(0);
    expect(needsReviewKeys(TRADE, "en")).toEqual([]);
  });

  it("uses Western digits only", () => {
    for (const language of LANGUAGES) {
      const bad = Object.keys(TRADE[language]).filter((k) =>
        BENGALI_DIGIT.test(entryText(language, k)),
      );
      expect(bad).toEqual([]);
    }
  });

  it("uses the same {name} set per key in English and Bengali", () => {
    const differ: string[] = [];
    for (const key of Object.keys(TRADE.en)) {
      if (!(key in TRADE.bn)) continue;
      const en = placeholders(entryText("en", key));
      const bn = placeholders(entryText("bn", key));
      if (en.join("|") !== bn.join("|")) differ.push(`${key}: en [${en}] bn [${bn}]`);
    }
    expect(differ).toEqual([]);
  });

  it("writes the currency keys as ₹, ₹ and $ in both languages", () => {
    // The three currency symbols are fixed by the product: INR twice, USD once.
    for (const language of LANGUAGES) {
      expect(entryText(language, "trade.currency.inr")).toBe("\u20B9");
      expect(entryText(language, "trade.currency.usd")).toBe("$");
    }
    expect(entryText("en", "trade.currency.inr")).toBe(entryText("bn", "trade.currency.inr"));
  });

  it("has trade.scope-note, non-empty, in both languages", () => {
    expect(SCOPE_NOTE_KEY).toBe("trade.scope-note");
    for (const language of LANGUAGES) {
      expect(/\S/.test(entryText(language, "trade.scope-note"))).toBe(true);
    }
  });
});
