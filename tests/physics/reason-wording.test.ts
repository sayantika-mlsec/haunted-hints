import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Misconception reasons (not hints, names or solutions) carry no formula symbols and no digits,
// and the English ones avoid calculation wording.
const LANGUAGES = ["en", "bn"] as const;
type Lang = (typeof LANGUAGES)[number];
const BANNED_SYMBOLS = ["=", "×", "÷", "²"];
const BANNED_ENGLISH = ["multiply", "multiplied", "divide by", "divided by", "reciprocal", "add them"];

function load(lang: Lang): Map<string, string> {
  const url = new URL(`../../apps/physics/i18n/${lang}.json`, import.meta.url);
  const json = JSON.parse(readFileSync(fileURLToPath(url), "utf8")) as Record<string, string | { text: string }>;
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(json)) {
    if (/^physics\..+-m\d+\.reason$/.test(key)) out.set(key, typeof value === "string" ? value : value.text);
  }
  return out;
}

describe("physics misconception reasons", () => {
  const catalogues = { en: load("en"), bn: load("bn") };

  it("finds the same reasons in both languages", () => {
    expect(catalogues.en.size).toBeGreaterThan(0);
    expect([...catalogues.bn.keys()].sort()).toEqual([...catalogues.en.keys()].sort());
  });

  for (const lang of LANGUAGES) {
    it(`${lang}: no formula symbols and no digits`, () => {
      for (const [key, text] of catalogues[lang]) {
        for (const symbol of BANNED_SYMBOLS) expect(text.includes(symbol), `${lang} ${key} has "${symbol}"`).toBe(false);
        expect(/[0-9]/.test(text), `${lang} ${key} has a digit`).toBe(false);
      }
    });
  }

  it("en: no calculation wording", () => {
    for (const [key, text] of catalogues.en) {
      const lower = text.toLowerCase();
      for (const phrase of BANNED_ENGLISH) expect(lower.includes(phrase), `en ${key} has "${phrase}"`).toBe(false);
    }
  });
});
