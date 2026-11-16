import { describe, expect, test } from "vitest";
import {
  MissingTranslationError,
  mergeCatalogues,
  needsReviewKeys,
  sharedCatalogues,
  translate,
  ENGINE_MESSAGE_KEYS,
} from "skeleton";
import type { Catalogues } from "skeleton";

const partA: Catalogues = {
  en: { "a.one": "One", "a.empty": "" },
  bn: { "a.one": { text: "এক", review: "needs-review" } },
};
const partB: Catalogues = {
  en: { "b.two": "Two" },
  bn: { "b.two": { text: "দুই", review: "reviewed" } },
};

describe("mergeCatalogues", () => {
  test("keeps languages apart", () => {
    // en: {a.one, a.empty} + {b.two}; bn: {a.one} + {b.two}. No key crosses languages.
    const r = mergeCatalogues([partA, partB]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Object.keys(r.catalogues.en).sort()).toEqual(["a.empty", "a.one", "b.two"]);
    expect(Object.keys(r.catalogues.bn).sort()).toEqual(["a.one", "b.two"]);
  });

  test("collision names key and language, no merged set", () => {
    // en "a.one" defined in both parts -> one error { key-collision, a.one, en }.
    const dup: Catalogues = { en: { "a.one": "Uno" }, bn: {} };
    const r = mergeCatalogues([partA, dup]);
    expect(r).toEqual({
      ok: false,
      errors: [{ code: "key-collision", key: "a.one", language: "en" }],
    });
    expect("catalogues" in r).toBe(false);
  });

  test("collision with empty text still collides, nothing overwritten", () => {
    // en "a.empty" is "" in partA and "x" in dup -> collision.
    const dup: Catalogues = { en: { "a.empty": "x" }, bn: {} };
    const r = mergeCatalogues([partA, dup]);
    expect(r.ok).toBe(false);
    expect(partA.en["a.empty"]).toBe("");
    const dup2: Catalogues = { en: { "k": "" }, bn: {} };
    const r2 = mergeCatalogues([dup2, { en: { "k": "" }, bn: {} }]);
    expect(r2.ok).toBe(false);
  });
});

describe("translate", () => {
  const cats = mergeCatalogues([partA, partB]);
  if (!cats.ok) throw new Error("setup");
  const c = cats.catalogues;

  test("returns stored text for plain and object entries", () => {
    // en "a.one" -> "One"; bn "a.one" -> "এক"
    expect(translate(c, "a.one", "en")).toBe("One");
    expect(translate(c, "a.one", "bn")).toBe("এক");
  });

  test("keys are case-sensitive", () => {
    // "A.one" is not "a.one"
    expect(() => translate(c, "A.one", "en")).toThrow(MissingTranslationError);
  });

  test("missing key throws naming key and language", () => {
    try {
      translate(c, "nope", "bn");
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(MissingTranslationError);
      const err = e as MissingTranslationError;
      expect(err.key).toBe("nope");
      expect(err.language).toBe("bn");
      expect(err.message).toContain("nope");
      expect(err.message).toContain("bn");
    }
  });

  test("empty and whitespace-only text throw", () => {
    // "" , "   ", "\t\n" all count as absent.
    const w: Catalogues = {
      en: { e: "", s: "   ", t: "\t\n", o: { text: " ", review: "reviewed" } },
      bn: {},
    };
    for (const k of ["e", "s", "t", "o"]) {
      expect(() => translate(w, k, "en")).toThrow(MissingTranslationError);
    }
  });

  test("language other than en/bn throws", () => {
    // "fr" and "EN" are not supported.
    expect(() => translate(c, "a.one", "fr")).toThrow(MissingTranslationError);
    expect(() => translate(c, "a.one", "EN")).toThrow(MissingTranslationError);
    expect(() => translate(c, "a.one", "")).toThrow(MissingTranslationError);
  });

  test("no fallback to the key or to the other language", () => {
    // "a.empty" exists in en (empty) but not in bn; "b.only-en" only in en.
    const only: Catalogues = { en: { "b.only-en": "Only" }, bn: {} };
    expect(() => translate(only, "b.only-en", "bn")).toThrow(MissingTranslationError);
    expect(() => translate(c, "a.empty", "en")).toThrow(MissingTranslationError);
  });

  test("text is returned unchanged: Western digits and unit symbols", () => {
    // "12 V, 3 A, 4 Ω, 36 W" stays exactly the same, Ω is U+03A9.
    const text = "12 V, 3 A, 4 \u03A9, 36 W";
    const u: Catalogues = {
      en: { u: text },
      bn: { u: { text: "প্রতিরোধ 4 \u03A9, 12 V", review: "needs-review" } },
    };
    expect(translate(u, "u", "en")).toBe(text);
    expect(translate(u, "u", "bn")).toBe("প্রতিরোধ 4 \u03A9, 12 V");
    expect(translate(u, "u", "en")).toContain("\u03A9");
  });

  test("shared catalogues return text for the five engine keys", () => {
    for (const k of ENGINE_MESSAGE_KEYS) {
      expect(translate(sharedCatalogues, k, "en")).toMatch(/\S/);
      expect(translate(sharedCatalogues, k, "bn")).toMatch(/\S/);
    }
  });
});

describe("needsReviewKeys", () => {
  test("sorted by UTF-16 code units, no duplicates, no plain strings, no reviewed", () => {
    // Keys: "b", "B", "a", "plain", "done". Code unit order: "B" (66) < "a" (97) < "b" (98).
    const c: Catalogues = {
      en: {},
      bn: {
        b: { text: "x", review: "needs-review" },
        B: { text: "x", review: "needs-review" },
        a: { text: "x", review: "needs-review" },
        plain: "x",
        done: { text: "x", review: "reviewed" },
      },
    };
    expect(needsReviewKeys(c, "bn")).toEqual(["B", "a", "b"]);
  });

  test("empty result when nothing needs review", () => {
    // en entries are plain strings -> [].
    expect(needsReviewKeys({ en: { a: "x" }, bn: {} }, "en")).toEqual([]);
    expect(needsReviewKeys({ en: {}, bn: {} }, "bn")).toEqual([]);
  });

  test("shared bn keys are all needs-review; shared en has none", () => {
    // Expected = the five engine keys + every "ui." key in sharedCatalogues.en, default sort.
    // Engine keys: engine.message.empty-input, engine.message.not-a-number,
    // engine.message.out-of-range, engine.message.unit-missing, engine.message.unit-mismatch.
    // Expected: the five engine keys plus every ui. key in the shared en catalogue, sorted.
    const uiKeys = Object.keys(sharedCatalogues.en).filter((k) => k.startsWith("ui."));
    const expected = [...ENGINE_MESSAGE_KEYS, ...uiKeys].sort();
    expect(needsReviewKeys(sharedCatalogues, "bn")).toEqual(expected);
    expect(needsReviewKeys(sharedCatalogues, "en")).toEqual([]);
  });
});
