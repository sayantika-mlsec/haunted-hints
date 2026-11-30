import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  checkMisconceptionKeys,
  checkParity,
  createLessonEngine,
  displayNumber,
  mergeCatalogues,
  sharedCatalogues,
  translate,
  validateLesson,
} from "skeleton";
import type { Catalogues, Language, LessonConfig, ProblemConfig } from "skeleton";
import { PHYSICS_CATALOGUES } from "../../apps/physics/src/catalogues";
import { KEYS } from "../../apps/physics/src/keys";
import { exploreKeys } from "../../apps/physics/src/explore/read-data";
import { DECIMALS_TABLE } from "../../apps/physics/problems/decimals-table";
import { EXPLORE_L1, EXPLORE_L2 } from "../../apps/physics/problems/explore-data";
import { LESSON_1 } from "../../apps/physics/problems/lesson-1";
import { LESSON_2 } from "../../apps/physics/problems/lesson-2";
import { PROBLEMS } from "../../apps/physics/problems/problems";
import { walkFiles } from "../helpers/scan";

const LANGUAGES: Language[] = ["en", "bn"];
const LESSONS: LessonConfig[] = [LESSON_1, LESSON_2];
const EXPLORES = [EXPLORE_L1, EXPLORE_L2];
const OHM_SIGN = "\u2126";
const BENGALI_DIGIT = /[\u09E6-\u09EF]/;

// English scoring words for the Result_Line, from the requirement that the line
// uses neutral words. Matched as whole words, ignoring case.
const ENGLISH_SCORING_WORDS = ["wrong", "incorrect", "mistake", "fail"];
// Bengali scoring words supplied by the developer's reviewer.
const BENGALI_SCORING_WORDS = [
  "\u09AD\u09C1\u09B2",
  "\u0985\u09B6\u09C1\u09A6\u09CD\u09A7",
  "\u09B8\u09A0\u09BF\u0995 \u09A8\u09AF\u09BC",
  "\u0985\u09B8\u09A0\u09BF\u0995",
  "\u09AC\u09CD\u09AF\u09B0\u09CD\u09A5",
  "\u09A4\u09CD\u09B0\u09C1\u099F\u09BF",
  "\u0985\u09B8\u09AB\u09B2",
];

const MERGED: Catalogues = (() => {
  const merged = mergeCatalogues([sharedCatalogues, PHYSICS_CATALOGUES]);
  if (!merged.ok) throw new Error("catalogues do not merge");
  return merged.catalogues;
})();

function entryText(catalogues: Catalogues, language: Language, key: string): string {
  const entry = catalogues[language][key];
  if (entry === undefined) throw new Error(`missing ${language} ${key}`);
  return typeof entry === "string" ? entry : entry.text;
}

function stringLeaves(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(stringLeaves);
  if (value !== null && typeof value === "object") {
    return Object.values(value).flatMap(stringLeaves);
  }
  return [];
}

function problemKeys(problem: ProblemConfig): string[] {
  const keys: string[] = [...problem.assumptionKeys];
  for (const g of problem.givens) keys.push(g.labelKey);
  for (const step of problem.steps) {
    keys.push(step.promptKey, step.hint1Key, step.hint2Key, step.hint3Key, step.solutionKey);
    for (const check of step.misconceptions) keys.push(check.nameKey, check.reasonKey);
  }
  return keys;
}

function lessonKeys(lesson: LessonConfig): string[] {
  return [
    ...lesson.predict.keys,
    ...lesson.observe.keys,
    ...lesson.explain.keys,
    ...lesson.problems.flatMap(problemKeys),
  ];
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** True when `word` appears in `text` as a whole word, ignoring case. */
function hasWholeWord(text: string, word: string): boolean {
  const edge = "[\\p{L}\\p{M}\\p{N}]";
  const re = new RegExp(`(?<!${edge})${escapeRegExp(word)}(?!${edge})`, "iu");
  return re.test(text);
}

describe("catalogue files", () => {
  const en = PHYSICS_CATALOGUES.en;
  const bn = PHYSICS_CATALOGUES.bn;

  it("has parity between the two Languages with no error", () => {
    const result = checkParity(PHYSICS_CATALOGUES);
    expect(result.errors).toEqual([]);
    expect(result.onlyInEn).toEqual([]);
    expect(result.onlyInBn).toEqual([]);
    expect(result.status).toBe("ok");
    expect(Object.keys(en).length).toBeGreaterThan(0);
  });

  it("starts every key with physics. and never with engine. or ui.", () => {
    for (const language of LANGUAGES) {
      for (const key of Object.keys(PHYSICS_CATALOGUES[language])) {
        expect(key.startsWith("physics."), `${language} ${key}`).toBe(true);
        expect(key.startsWith("engine."), `${language} ${key}`).toBe(false);
        expect(key.startsWith("ui."), `${language} ${key}`).toBe(false);
      }
    }
  });

  it("has non-empty text, no Bengali digit and no Ohm sign in every entry", () => {
    for (const language of LANGUAGES) {
      for (const key of Object.keys(PHYSICS_CATALOGUES[language])) {
        const text = entryText(PHYSICS_CATALOGUES, language, key);
        expect(text.trim().length, `${language} ${key}`).toBeGreaterThan(0);
        expect(BENGALI_DIGIT.test(text), `${language} ${key} Bengali digit`).toBe(false);
        expect(text.includes(OHM_SIGN), `${language} ${key} U+2126`).toBe(false);
      }
    }
  });

  it("writes every Bengali entry as an object with a review status", () => {
    for (const key of Object.keys(bn)) {
      const entry = bn[key];
      expect(typeof entry, key).toBe("object");
      if (typeof entry === "object") {
        expect(["needs-review", "reviewed"], key).toContain(entry.review);
      }
    }
  });

  it("rejects a plain string as a Bengali entry", () => {
    const result = checkParity({ en: { "physics.x": "x" }, bn: { "physics.x": "x" } });
    expect(result.errors).toEqual([
      { code: "review-status-missing", key: "physics.x", language: "bn" },
    ]);
  });

  it("merges with the shared catalogue without a key collision", () => {
    const merged = mergeCatalogues([sharedCatalogues, PHYSICS_CATALOGUES]);
    expect(merged.ok).toBe(true);
    if (!merged.ok) expect(merged.errors.map((e) => e.code)).not.toContain("key-collision");
  });
});

describe("lessons against the catalogues", () => {
  it("builds both Lessons in both Languages", () => {
    let calls = 0;
    for (const lesson of LESSONS) {
      for (const language of LANGUAGES) {
        const result = createLessonEngine(lesson, MERGED, language);
        calls += 1;
        expect(result.ok, `${lesson.id} ${language}`).toBe(true);
      }
    }
    expect(calls).toBe(4);
  });

  it("reports no validation error for either Lesson", () => {
    for (const lesson of LESSONS) {
      expect(validateLesson(lesson, MERGED), lesson.id).toEqual([]);
    }
  });

  it("reports no missing misconception key for any Problem", () => {
    for (const problem of PROBLEMS) {
      expect(checkMisconceptionKeys(problem, MERGED), problem.id).toEqual([]);
    }
  });
});

describe("hint rules", () => {
  // Hand-worked: ohm-1-s1 hint 3 is "R = V ÷ I = 9 ÷ 1.5. Work out the division."
  // and its solution is "R = V ÷ I = 9 V ÷ 1.5 A = 6 Ω.". The two differ, and hint 1
  // holds no digit.
  it("keeps hint 3 different from the solution in both Languages", () => {
    for (const problem of PROBLEMS) {
      for (const step of problem.steps) {
        for (const language of LANGUAGES) {
          const hint3 = entryText(MERGED, language, step.hint3Key);
          const solution = entryText(MERGED, language, step.solutionKey);
          expect(hint3, `${step.id} ${language}`).not.toBe(solution);
        }
      }
    }
  });

  it("keeps hint 1 free of the digits 0 to 9 in English", () => {
    for (const problem of PROBLEMS) {
      for (const step of problem.steps) {
        expect(entryText(MERGED, "en", step.hint1Key), step.id).not.toMatch(/[0-9]/);
      }
    }
  });
});

describe("Result_Line wording", () => {
  const resultKeys = [
    KEYS.result.linePredicted,
    KEYS.result.lineObserved,
    KEYS.result.lineTo,
    KEYS.result.lineMatch,
    KEYS.result.lineNoMatch,
    ...EXPLORES.flatMap((data) => data.options.map((o) => o.labelKey)),
    ...EXPLORES.map((data) => {
      const summary = data.outputs.find((o) => o.id === data.summaryOutputId);
      if (summary === undefined) throw new Error("no summary output in " + data.legendKey);
      return summary.labelKey;
    }),
  ];

  it("finds scoring words in made-up text and skips longer words", () => {
    expect(hasWholeWord("That is Wrong.", "wrong")).toBe(true);
    expect(hasWholeWord("A wrongdoing.", "wrong")).toBe(false);
    expect(hasWholeWord("\u098F\u099F\u09BF \u09AD\u09C1\u09B2\u0964", BENGALI_SCORING_WORDS[0] as string)).toBe(true);
    expect(hasWholeWord("\u09AD\u09C1\u09B2\u09AD\u09BE\u09B2", BENGALI_SCORING_WORDS[0] as string)).toBe(false);
  });

  it("holds no English scoring word in the English texts", () => {
    for (const key of resultKeys) {
      const text = entryText(MERGED, "en", key);
      for (const word of ENGLISH_SCORING_WORDS) {
        expect(hasWholeWord(text, word), `${key}: ${word}`).toBe(false);
      }
    }
  });

  it("holds no Bengali scoring word in the Bengali texts", () => {
    for (const key of resultKeys) {
      const text = entryText(MERGED, "bn", key);
      for (const word of BENGALI_SCORING_WORDS) {
        expect(hasWholeWord(text, word), `${key}: ${word}`).toBe(false);
      }
    }
  });
});

describe("keys and the catalogues", () => {
  // Hand-worked: "physics.circuit.bulb" is named by KEYS.circuit.bulb. It has the
  // English text "Bulb." and a Bengali text that is not empty.
  it(
    "Feature: physics-app, Property 8: Every key the App uses exists in both Languages",
    { timeout: 120_000 },
    () => {
      // Validates: Requirements 2.8, 2.9, 6.3, 9.2, 9.5, 9.6, 9.11, 15.9
      const used = new Set<string>([
        ...LESSONS.flatMap(lessonKeys),
        ...EXPLORES.flatMap(exploreKeys),
        ...stringLeaves(KEYS),
      ]);
      expect(used.size).toBeGreaterThan(0);
      for (const key of used) {
        for (const language of LANGUAGES) {
          expect(translate(MERGED, key, language).trim().length, `${language} ${key}`).toBeGreaterThan(0);
        }
      }
      expect(translate(MERGED, KEYS.circuit.bulb, "en")).toBe("Bulb.");
    },
  );

  it("has no dead key: every literal is in both catalogues and every catalogue key is a literal", () => {
    const roots = ["../../apps/physics/src", "../../apps/physics/problems"];
    const literals = new Set<string>();
    for (const root of roots) {
      const dir = fileURLToPath(new URL(root, import.meta.url));
      for (const file of walkFiles(dir)) {
        const text = readFileSync(fileURLToPath(new URL(`${root}/${file}`, import.meta.url)), "utf8");
        for (const m of text.matchAll(/(["'`])(physics\.[^"'`$\s]*)\1/g)) {
          literals.add(m[2] as string);
        }
      }
    }
    expect(literals.size).toBeGreaterThan(0);
    for (const language of LANGUAGES) {
      const catalogue = PHYSICS_CATALOGUES[language];
      for (const key of literals) {
        expect(Object.prototype.hasOwnProperty.call(catalogue, key), `${language} ${key}`).toBe(true);
      }
      for (const key of Object.keys(catalogue)) {
        expect(literals.has(key), `${language} ${key} is never used`).toBe(true);
      }
    }
  });
});

describe("solution texts", () => {
  // Hand-worked: ohm-1-s1 answers 6 with unit "Ω" and 0 decimals, so both
  // solution texts hold "6 Ω". energy-1-s3 answers 120 with unit "₹", so both
  // hold "₹120". energy-1-s1 answers 0.5 with 1 decimal, so both hold "0.5 kWh".
  it("solution text holds the displayed answer and its unit, in both Languages", () => {
    const rupee = "\u20B9";
    let checked = 0;
    for (const problem of PROBLEMS) {
      for (const step of problem.steps) {
        const unit = step.answer.unit;
        if (unit === null) throw new Error(`${step.id} has no unit`);
        const decimals = DECIMALS_TABLE[step.id];
        if (decimals === undefined) throw new Error(`${step.id} has no decimals`);
        const shown = displayNumber(step.answer.value, decimals);
        const expected =
          unit === rupee
            ? new RegExp(`${escapeRegExp(rupee)}${escapeRegExp(shown)}(?![0-9]|\\.[0-9])`)
            : new RegExp(`(?<![0-9.])${escapeRegExp(shown)}\u00a0${escapeRegExp(unit)}`);
        for (const language of LANGUAGES) {
          const text = entryText(MERGED, language, step.solutionKey);
          expect(text, `${step.id} ${language}`).toMatch(expected);
          checked += 1;
        }
      }
    }
    expect(checked).toBe(PROBLEMS.flatMap((p) => p.steps).length * 2);
  });
});
