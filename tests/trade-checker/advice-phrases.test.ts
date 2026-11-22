import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Catalogue, Catalogues } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { buildLearnPlan } from "../../apps/trade-checker/src/learn/plan";
import { ADVICE_PHRASES, ALLOWED_LABELS, findAdvicePhrases } from "../helpers/advice-phrases";
import { ALL_VALID_POSITIONS, rawFromPosition } from "./helpers/trade-grid";

function loadEnglish(): Catalogue {
  const url = new URL("../../apps/trade-checker/i18n/en.json", import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), "utf8")) as Catalogue;
}

function loadBengali(): Catalogue {
  const url = new URL("../../apps/trade-checker/i18n/bn.json", import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), "utf8")) as Catalogue;
}

describe("advice phrase list", () => {
  it("holds twelve phrases and three allowed labels", () => {
    expect(ADVICE_PHRASES).toHaveLength(12);
    expect(new Set(ADVICE_PHRASES).size).toBe(12);
    expect(ALLOWED_LABELS).toEqual(["Buy price", "sell side", "take-profit"]);
  });
});

describe("scan of in-memory texts", () => {
  for (const phrase of ADVICE_PHRASES) {
    it(`reports "${phrase}" in any letter case`, () => {
      const text = `Note: ${phrase.toUpperCase()} for this position.`;
      expect(findAdvicePhrases(text)).toEqual([phrase]);
    });

    it(`reports nothing for a text near "${phrase}"`, () => {
      const near = phrase.slice(0, -1);
      expect(findAdvicePhrases(`The cost maths: ${near}.`)).toEqual([]);
    });
  }

  for (const label of ALLOWED_LABELS) {
    it(`allows the label "${label}"`, () => {
      expect(findAdvicePhrases(label)).toEqual([]);
      expect(findAdvicePhrases(label.toUpperCase())).toEqual([]);
    });
  }
});

describe("English static catalogue", () => {
  it("holds no Advice_Phrase in any entry text", () => {
    const catalogue = loadEnglish();
    const keys = Object.keys(catalogue);
    expect(keys.length).toBeGreaterThan(0);
    const hits: string[] = [];
    for (const key of keys) {
      const entry = catalogue[key];
      const text = typeof entry === "string" ? entry : (entry?.text ?? "");
      for (const phrase of findAdvicePhrases(text)) hits.push(`${key}: ${phrase}`);
    }
    expect(hits).toEqual([]);
  });
});

// Property 11 on the real texts: the English run-time entries on the position grid.
describe("English run-time entries", () => {
  it("hold no Advice_Phrase on any grid position, with and without a shares override", { timeout: 120_000 }, () => {
    const templates: Catalogues = { en: loadEnglish(), bn: loadBengali() };
    const hits = new Set<string>();
    let scanned = 0;
    for (const position of ALL_VALID_POSITIONS) {
      for (const override of [null, 1, 7, 100]) {
        const analysis = analyseTrade({ ...rawFromPosition(position), sharesOverride: override });
        if (analysis.kind !== "ready") throw new Error(`expected ready, got ${analysis.kind}`);
        const { runEntries } = buildLearnPlan(analysis, templates);
        for (const [key, entry] of Object.entries(runEntries.en)) {
          scanned += 1;
          const text = typeof entry === "string" ? entry : entry.text;
          for (const phrase of findAdvicePhrases(text)) hits.add(`${key}: ${phrase}`);
        }
      }
    }
    expect(scanned).toBeGreaterThan(0);
    expect([...hits]).toEqual([]);
  });
});
