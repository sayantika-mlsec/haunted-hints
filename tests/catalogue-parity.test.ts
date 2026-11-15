import { describe, expect, test } from "vitest";
import {
  ENGINE_MESSAGE_KEYS,
  checkMisconceptionKeys,
  checkParity,
  sharedCatalogues,
} from "skeleton";
import type { Catalogues } from "skeleton";
import { makeLesson, testCatalogues } from "./fixtures/arithmetic";

const nr = (text: string) => ({ text, review: "needs-review" as const });

describe("checkParity on the shared catalogues (R14.4, R18.8)", () => {
  test("passes with an empty error list", () => {
    const result = checkParity(sharedCatalogues);
    // On failure the diff lists every key and code.
    expect(result.errors).toEqual([]);
    expect(result.status).toBe("ok");
    expect(result.onlyInEn).toEqual([]);
    expect(result.onlyInBn).toEqual([]);
  });

  test("has the five engine keys, Bengali entries are needs-review", () => {
    expect(ENGINE_MESSAGE_KEYS).toHaveLength(5);
    for (const key of ENGINE_MESSAGE_KEYS) {
      expect(typeof sharedCatalogues.en[key]).toBe("string");
      const bn = sharedCatalogues.bn[key];
      expect(typeof bn).toBe("object");
      expect(typeof bn === "string" ? null : bn.review).toBe("needs-review");
    }
  });
});

describe("checkParity on crafted catalogues", () => {
  test("key only in en: listed once, reported as absent in bn", () => {
    // en {a, b}, bn {a}: onlyInEn = [b]; error: key b missing in bn.
    const result = checkParity({ en: { a: "A", b: "B" }, bn: { a: nr("ক") } });
    expect(result.status).toBe("failed");
    expect(result.onlyInEn).toEqual(["b"]);
    expect(result.onlyInBn).toEqual([]);
    expect(result.errors).toEqual([{ code: "key-missing", key: "b", language: "bn" }]);
  });

  test("key only in bn: listed once, reported as absent in en", () => {
    // en {a}, bn {a, c}: onlyInBn = [c]; error: key c missing in en.
    const result = checkParity({ en: { a: "A" }, bn: { a: nr("ক"), c: nr("গ") } });
    expect(result.status).toBe("failed");
    expect(result.onlyInEn).toEqual([]);
    expect(result.onlyInBn).toEqual(["c"]);
    expect(result.errors).toEqual([{ code: "key-missing", key: "c", language: "en" }]);
  });

  test("lists sort by UTF-16 code units", () => {
    // Code units: "B" 0x42 < "a" 0x61 < "é" 0xE9. Insertion order is z, é, a, B.
    const en = { z: "z", "é": "é", a: "a", B: "B" };
    const result = checkParity({ en, bn: {} });
    expect(result.onlyInEn).toEqual(["B", "a", "z", "é"]);
    // "z" 0x7A < "é" 0xE9, so z comes before é.
    const bnOnly = checkParity({ en: {}, bn: { z: nr("z"), "é": nr("é"), a: nr("a"), B: nr("B") } });
    expect(bnOnly.onlyInBn).toEqual(["B", "a", "z", "é"]);
  });

  test("review-status-missing: Bengali plain string", () => {
    const result = checkParity({ en: { a: "A" }, bn: { a: "ক" } });
    expect(result.status).toBe("failed");
    expect(result.errors).toEqual([
      { code: "review-status-missing", key: "a", language: "bn" },
    ]);
  });

  test("review-status-missing: Bengali object with no review", () => {
    const bn = { a: { text: "ক" } } as unknown as Catalogues["bn"];
    const result = checkParity({ en: { a: "A" }, bn });
    expect(result.errors).toEqual([
      { code: "review-status-missing", key: "a", language: "bn" },
    ]);
  });

  test("English plain strings are exempt; reviewed is accepted in bn", () => {
    const result = checkParity({
      en: { a: "A" },
      bn: { a: { text: "ক", review: "reviewed" } },
    });
    expect(result.status).toBe("ok");
    expect(result.errors).toEqual([]);
  });

  test("non-western-digit: once per key and Language", () => {
    // U+09E7 U+09E8 = Bengali digits one and two. Two digits in one text still give one error.
    const result = checkParity({
      en: { a: "A \u09E7\u09E8", b: "B 12" },
      bn: { a: nr("ক \u09E7\u09E8"), b: nr("খ 12") },
    });
    expect(result.status).toBe("failed");
    expect(result.errors).toEqual([
      { code: "non-western-digit", key: "a", language: "en" },
      { code: "non-western-digit", key: "a", language: "bn" },
    ]);
  });

  test("digit range is U+09E6 to U+09EF", () => {
    const edge = (s: string) =>
      checkParity({ en: { a: "A" }, bn: { a: nr(s) } }).errors.length;
    expect(edge("\u09E6")).toBe(1); // first digit
    expect(edge("\u09EF")).toBe(1); // last digit
    expect(edge("\u09E5")).toBe(0); // danda-range neighbour, not a digit
    expect(edge("\u09F0")).toBe(0); // next code point, not a digit
  });

  test("a failing run reports every code and key", () => {
    const result = checkParity({
      en: { a: "A", x: "X" },
      bn: { a: "\u09E7", y: nr("ক") },
    });
    // bn.a plain string and digit; x missing in bn; y missing in en.
    expect(result.errors).toEqual([
      { code: "key-missing", key: "x", language: "bn" },
      { code: "key-missing", key: "y", language: "en" },
      { code: "review-status-missing", key: "a", language: "bn" },
      { code: "non-western-digit", key: "a", language: "bn" },
    ]);
  });
});

describe("checkMisconceptionKeys", () => {
  const lesson = makeLesson();
  const problem = lesson.problems[0];
  const full = testCatalogues(lesson);

  test("fixture passes", () => {
    expect(checkMisconceptionKeys(problem, full)).toEqual([]);
  });

  test("missing key in one Language reports key and Language", () => {
    const bn = { ...full.bn };
    delete bn["fx.s1.m1.name"];
    expect(checkMisconceptionKeys(problem, { en: full.en, bn })).toEqual([
      { code: "key-missing", key: "fx.s1.m1.name", language: "bn" },
    ]);
  });

  test("empty and whitespace-only text count as missing, in both Languages", () => {
    const en = { ...full.en, "fx.s1.m1.reason": "" };
    const bn = { ...full.bn, "fx.s1.m2.name": nr(" \t\n") };
    expect(checkMisconceptionKeys(problem, { en, bn })).toEqual([
      { code: "key-missing", key: "fx.s1.m1.reason", language: "en" },
      { code: "key-missing", key: "fx.s1.m2.name", language: "bn" },
    ]);
  });

  test("key absent from both Languages gives two errors", () => {
    const en = { ...full.en };
    const bn = { ...full.bn };
    delete en["fx.s1.m2.reason"];
    delete bn["fx.s1.m2.reason"];
    expect(checkMisconceptionKeys(problem, { en, bn })).toEqual([
      { code: "key-missing", key: "fx.s1.m2.reason", language: "en" },
      { code: "key-missing", key: "fx.s1.m2.reason", language: "bn" },
    ]);
  });
});
