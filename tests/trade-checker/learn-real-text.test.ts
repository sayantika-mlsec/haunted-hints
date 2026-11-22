import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { mergeCatalogues, sharedCatalogues, validateLesson } from "skeleton";
import type { Catalogue, CatalogueEntry, Catalogues, Language } from "skeleton";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { buildLearnPlan } from "../../apps/trade-checker/src/learn/plan";
import { ALLOWED_PLACEHOLDERS, runValues, type ReadyAnalysis } from "../../apps/trade-checker/src/learn/run-entries";
import { LEARN_STATIC_KEYS, MISC_IDS, STEP_IDS, templateKey } from "../../apps/trade-checker/src/learn/keys";
import { placeholders } from "../../apps/trade-checker/src/learn/templates";
import { ALL_VALID_POSITIONS, rawFromPosition } from "./helpers/trade-grid";

const LANGUAGES: Language[] = ["en", "bn"];
const OVERRIDES: (number | null)[] = [null, 1, 7, 100];
const DIGIT = /[0-9\u09E6-\u09EF]/;

function load(name: string): Catalogue {
  const url = new URL(`../../apps/trade-checker/i18n/${name}.json`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), "utf8")) as Catalogue;
}

const TRADE: Catalogues = { en: load("en"), bn: load("bn") };

function textOf(entry: CatalogueEntry | undefined): string {
  if (entry === undefined) throw new Error("missing entry");
  return typeof entry === "string" ? entry : entry.text;
}

/** Every number token of a text: digits with an optional decimal part. */
function numberTokens(text: string): string[] {
  return text.match(/[0-9]+(?:\.[0-9]+)?/g) ?? [];
}

function ready(position: (typeof ALL_VALID_POSITIONS)[number], override: number | null): ReadyAnalysis {
  const a = analyseTrade({ ...rawFromPosition(position), sharesOverride: override });
  if (a.kind !== "ready") throw new Error(`expected ready, got ${a.kind}`);
  return a;
}

const cases = ALL_VALID_POSITIONS.flatMap((p) => OVERRIDES.map((o) => ({ p, o })));

describe("Learn_Templates in the real catalogues", () => {
  it("hold the same {name} set in both languages", () => {
    const differ: string[] = [];
    let checked = 0;
    for (const key of LEARN_STATIC_KEYS.filter((k) => k.startsWith("trade.learn.template."))) {
      const en = placeholders(textOf(TRADE.en[key]));
      const bn = placeholders(textOf(TRADE.bn[key]));
      checked += 1;
      if (en.join("|") !== bn.join("|")) differ.push(`${key}: en [${en}] bn [${bn}]`);
    }
    expect(checked).toBe(16);
    expect(differ).toEqual([]);
  });

  it("use only the names of the placeholder contract", () => {
    for (const step of STEP_IDS) {
      for (const part of ["hint3", "solution", ...MISC_IDS[step].map((id) => `misc.${id}.reason`)]) {
        const allowed = ALLOWED_PLACEHOLDERS[`${step}.${part}`] ?? [];
        for (const lang of LANGUAGES) {
          for (const name of placeholders(textOf(TRADE[lang][templateKey(step, part)]))) {
            expect(allowed, `${lang} ${step}.${part}`).toContain(name);
          }
        }
      }
    }
  });
});

describe("real texts on the position grid", { timeout: 120_000 }, () => {
  it("merges, validates, fills every run entry and keeps hints free of the answer", () => {
    let ran = 0;
    for (const { p, o } of cases) {
      const a = ready(p, o);
      const label = `${p.profile} ${p.account}/${p.buyPrice}/${p.stop}/${p.target} override ${String(o)}`;
      const plan = buildLearnPlan(a, TRADE);
      ran += 1;

      // No key-collision when the run-time entries join the real catalogues.
      const merged = mergeCatalogues([sharedCatalogues, TRADE, plan.runEntries]);
      expect(merged.ok, label).toBe(true);
      if (!merged.ok) continue;

      // The plan is a valid lesson against the real texts.
      expect(validateLesson(plan.lesson, merged.catalogues), label).toEqual([]);

      // Every run-time entry: both languages, no brace left, Bengali needs-review.
      const runKeys = Object.keys(plan.runEntries.en);
      expect(runKeys.length, label).toBeGreaterThan(0);
      expect(Object.keys(plan.runEntries.bn).sort(), label).toEqual([...runKeys].sort());
      for (const key of runKeys) {
        expect(textOf(plan.runEntries.en[key]).includes("{"), `${label} en ${key}`).toBe(false);
        const bn = plan.runEntries.bn[key];
        expect(typeof bn, `${label} bn ${key}`).toBe("object");
        if (typeof bn === "object") {
          expect(bn.review).toBe("needs-review");
          expect(bn.text.includes("{"), `${label} bn ${key}`).toBe(false);
        }
      }

      // Hints never hold the displayed answer; hints 1 and 2 hold no digit.
      const problemSteps = plan.lesson.problems[0]!.steps;
      for (const planned of plan.steps) {
        const step = problemSteps.find((s) => s.id === planned.id)!;
        for (const lang of LANGUAGES) {
          const cat = merged.catalogues[lang];
          const h1 = textOf(cat[step.hint1Key]);
          const h2 = textOf(cat[step.hint2Key]);
          const h3 = textOf(cat[step.hint3Key]);
          for (const [n, text] of [[1, h1], [2, h2], [3, h3]] as const) {
            expect(numberTokens(text).includes(planned.answerText), `${label} ${lang} ${planned.id} hint ${n}`).toBe(false);
          }
          expect(DIGIT.test(h1), `${label} ${lang} ${planned.id} hint 1 digit`).toBe(false);
          expect(DIGIT.test(h2), `${label} ${lang} ${planned.id} hint 2 digit`).toBe(false);
        }

        // No placeholder value in a hint 3 equals the step's displayed answer (a grid property).
        const values = runValues(a);
        for (const name of ALLOWED_PLACEHOLDERS[`${planned.id}.hint3`] ?? []) {
          expect(values[name], `${label} ${planned.id} {${name}}`).not.toBe(planned.answerText);
        }
      }
    }
    expect(ran).toBe(cases.length);
  });
});
