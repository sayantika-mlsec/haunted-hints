import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Learn-mode misconception reasons (not hints, names or solutions): placeholders are removed first,
// then no formula symbols and no digits, except the text "1R". English avoids calculation wording.
const LANGUAGES = ["en", "bn"] as const;
type Lang = (typeof LANGUAGES)[number];
const BANNED_SYMBOLS = ["=", "×", "÷"];
const BANNED_ENGLISH = ["multiply", "subtract", "divide", "come off", "take the smaller"];

function load(lang: Lang): Map<string, string> {
  const url = new URL(`../../apps/trade-checker/i18n/${lang}.json`, import.meta.url);
  const json = JSON.parse(readFileSync(fileURLToPath(url), "utf8")) as Record<string, string | { text: string }>;
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(json)) {
    if (/^trade\.learn\.template\..+\.misc\..+\.reason$/.test(key)) {
      out.set(key, typeof value === "string" ? value : value.text);
    }
  }
  return out;
}

const withoutPlaceholders = (text: string): string => text.replace(/\{[^}]*\}/g, "");
const names = (text: string): string[] => [...text.matchAll(/\{([^}]*)\}/g)].map((m) => m[1] ?? "").sort();

describe("trade checker learn-mode misconception reasons", () => {
  const catalogues = { en: load("en"), bn: load("bn") };

  it("finds the same reasons in both languages, with the same placeholders", () => {
    expect(catalogues.en.size).toBeGreaterThan(0);
    expect([...catalogues.bn.keys()].sort()).toEqual([...catalogues.en.keys()].sort());
    for (const [key, text] of catalogues.en) expect(names(catalogues.bn.get(key) ?? "")).toEqual(names(text));
  });

  for (const lang of LANGUAGES) {
    it(`${lang}: no formula symbols and no digits, except 1R`, () => {
      for (const [key, text] of catalogues[lang]) {
        const plain = withoutPlaceholders(text).replace(/1R/g, "");
        for (const symbol of BANNED_SYMBOLS) expect(plain.includes(symbol), `${lang} ${key} has "${symbol}"`).toBe(false);
        expect(/[0-9]/.test(plain), `${lang} ${key} has a digit`).toBe(false);
      }
    });
  }

  it("en: no calculation wording", () => {
    for (const [key, text] of catalogues.en) {
      const lower = withoutPlaceholders(text).toLowerCase();
      for (const phrase of BANNED_ENGLISH) expect(lower.includes(phrase), `en ${key} has "${phrase}"`).toBe(false);
    }
  });
});
