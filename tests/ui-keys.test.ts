import { describe, expect, test } from "vitest";
import {
  ENGINE_MESSAGE_KEYS,
  checkParity,
  mergeCatalogues,
  needsReviewKeys,
  sharedCatalogues,
} from "skeleton";
import type { Catalogue } from "skeleton";
import { UI_KEYS } from "../skeleton/src/ui/ui-keys";
import { makeLesson } from "./fixtures/arithmetic";
import { uiCatalogues } from "./fixtures/ui";

// The keys named by R5.6.
const R56_KEYS = [
  "ui.language.group",
  "ui.language.en",
  "ui.language.bn",
  "ui.phase.predict.title",
  "ui.phase.observe.title",
  "ui.phase.explain.title",
  "ui.phase.practise.title",
  "ui.phase.completed.title",
  "ui.phase.completed.message",
  "ui.phase.next",
  "ui.phase.start-practise",
  "ui.practise.assumptions",
  "ui.practise.givens",
  "ui.practise.step-label",
  "ui.practise.step-of",
  "ui.practise.answer-label",
  "ui.practise.unit-label",
  "ui.practise.unit-placeholder",
  "ui.practise.submit",
  "ui.practise.advance",
  "ui.practise.step-correct",
  "ui.practise.step-revealed",
  "ui.practise.answer-is",
  "ui.practise.worked-steps",
  "ui.practise.no-tries-notice",
  "ui.budget.label",
  "ui.budget.of",
  "ui.feedback.hint-label",
  "ui.feedback.misconception-label",
  "ui.feedback.message-label",
  "ui.feedback.hint-level-label",
];

const FORBIDDEN = /bulb|light|dim|sound|audio|voltage|resistance|lamp|flicker|glow|colou?r|volume|ohm/i;

const textOf = (entry: Catalogue[string] | undefined): string =>
  entry === undefined ? "" : typeof entry === "string" ? entry : entry.text;

describe("UI_KEYS (R5.6)", () => {
  test("holds exactly the thirty-one keys, no duplicates", () => {
    // Count of the R5.6 list: 3 language + 8 phase + 14 practise + 2 budget + 4 feedback = 31.
    expect(R56_KEYS).toHaveLength(31);
    expect(new Set(UI_KEYS).size).toBe(UI_KEYS.length);
    expect(UI_KEYS).toHaveLength(31);
  });

  test("the R5.6 list is a subset of UI_KEYS", () => {
    for (const key of R56_KEYS) expect(UI_KEYS as readonly string[]).toContain(key);
  });
});

describe("UI catalogue entries (R5.2 to R5.5)", () => {
  test("every key exists in both languages with non-empty text and Western digits only", () => {
    for (const key of UI_KEYS) {
      for (const language of ["en", "bn"] as const) {
        const text = textOf(sharedCatalogues[language][key]);
        expect(text.trim(), `${language}:${key}`).not.toBe("");
        // U+09E6 to U+09EF are the Bengali digits; \p{Nd} catches every other non-ASCII digit.
        expect(/(?![0-9])\p{Nd}/u.test(text), `${language}:${key}`).toBe(false);
      }
    }
  });

  test("English entries are plain strings and Bengali ui. entries are needs-review objects", () => {
    for (const key of UI_KEYS) {
      expect(typeof sharedCatalogues.en[key]).toBe("string");
      const bn = sharedCatalogues.bn[key];
      expect(typeof bn).toBe("object");
      expect(typeof bn === "string" ? null : bn?.review).toBe("needs-review");
    }
    const bn = sharedCatalogues.bn;
    for (const key of Object.keys(bn).filter((k) => k.startsWith("ui."))) {
      const entry = bn[key];
      expect(typeof entry === "string" ? null : entry?.review, key).toBe("needs-review");
    }
  });

  test("both separator keys are / in both languages", () => {
    for (const key of ["ui.practise.step-of", "ui.budget.of"]) {
      expect(textOf(sharedCatalogues.en[key])).toBe("/");
      expect(textOf(sharedCatalogues.bn[key])).toBe("/");
    }
  });

  test("parity check has no errors", () => {
    expect(checkParity(sharedCatalogues).errors).toEqual([]);
  });

  test("needsReviewKeys lists the five engine keys and thirty-one ui keys, sorted", () => {
    // 5 engine + 31 ui = 36 keys, sorted by UTF-16 code unit (default sort).
    const expected = [...ENGINE_MESSAGE_KEYS, ...UI_KEYS].sort();
    expect(expected).toHaveLength(36);
    expect(needsReviewKeys(sharedCatalogues, "bn")).toEqual(expected);
  });

  test("merging with the lesson fixture catalogues has no key-collision (R18.19)", () => {
    // uiCatalogues merges the lesson texts with sharedCatalogues through mergeCatalogues and throws on key-collision.
    const merged = uiCatalogues(makeLesson());
    expect(Object.keys(merged.en)).toEqual(expect.arrayContaining([...UI_KEYS]));
    // Merging the shared catalogues with themselves is the control case: every key collides.
    const again = mergeCatalogues([sharedCatalogues, merged]);
    expect(again.ok).toBe(false);
  });
});

describe("Forbidden terms and subject words (R17.2, R17.3)", () => {
  test("no key name or text matches the Forbidden_Terms", () => {
    for (const key of UI_KEYS) {
      expect(FORBIDDEN.test(key), key).toBe(false);
      for (const language of ["en", "bn"] as const) {
        expect(FORBIDDEN.test(textOf(sharedCatalogues[language][key])), `${language}:${key}`).toBe(false);
      }
    }
  });
});

// Property 1 is checked by enumerating every key. The key set is finite (30 keys, 2 languages),
// so the enumeration covers the whole input space.
describe("Property 1", () => {
  test(
    "Feature: shared-ui, Property 1: UI keys are complete, consistent, and collision-free",
    { timeout: 120_000 },
    () => {
      // Validates: Requirements 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 17.2, 17.3, 18.19
      const keySet = new Set<string>(UI_KEYS);

      // Forward direction: each UI key is a ui. key, not an engine. key, and complete in both languages.
      for (const key of UI_KEYS) {
        expect(key.startsWith("ui."), key).toBe(true);
        expect(key.startsWith("engine."), key).toBe(false);
        for (const language of ["en", "bn"] as const) {
          const entry = sharedCatalogues[language][key];
          expect(entry, `${language}:${key}`).toBeDefined();
          const text = textOf(entry).trim();
          expect(text, `${language}:${key}`).not.toBe("");
          expect(/(?![0-9])\p{Nd}/u.test(text), `${language}:${key}`).toBe(false);
        }
        const bn = sharedCatalogues.bn[key];
        expect(typeof bn === "string" ? null : bn?.review, key).toBe("needs-review");
      }

      // Reverse direction: every ui. key in either shared catalogue is in UI_KEYS.
      for (const language of ["en", "bn"] as const) {
        for (const key of Object.keys(sharedCatalogues[language]).filter((k) => k.startsWith("ui."))) {
          expect(keySet.has(key), `${language}:${key}`).toBe(true);
        }
      }
      for (const key of Object.keys(sharedCatalogues.bn).filter((k) => k.startsWith("ui."))) {
        const entry = sharedCatalogues.bn[key];
        expect(typeof entry === "string" ? null : entry?.review, key).toBe("needs-review");
      }

      // Parity, collision-free merge, and Forbidden_Terms.
      expect(checkParity(sharedCatalogues).errors).toEqual([]);
      const merged = uiCatalogues(makeLesson());
      for (const language of ["en", "bn"] as const) {
        for (const key of UI_KEYS) expect(merged[language][key], `${language}:${key}`).toBeDefined();
      }
      for (const key of UI_KEYS) {
        expect(FORBIDDEN.test(key), key).toBe(false);
        for (const language of ["en", "bn"] as const) {
          expect(FORBIDDEN.test(textOf(sharedCatalogues[language][key])), `${language}:${key}`).toBe(false);
        }
      }
    },
  );
});
