import type { Catalogue, Catalogues, Language } from "./types";
import enJson from "../i18n/en.json";
import bnJson from "../i18n/bn.json";

const LANGUAGES: Language[] = ["en", "bn"];

const has = (obj: object, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(obj, key);

export class MissingTranslationError extends Error {
  readonly key: string;
  readonly language: string;
  constructor(key: string, language: string) {
    super(`Missing translation for key "${key}" in language "${language}"`);
    this.name = "MissingTranslationError";
    this.key = key;
    this.language = language;
  }
}

export type MergeError = { code: "key-collision"; key: string; language: Language };

export function mergeCatalogues(
  parts: Catalogues[],
): { ok: true; catalogues: Catalogues } | { ok: false; errors: MergeError[] } {
  const merged: Catalogues = { en: {}, bn: {} };
  const errors: MergeError[] = [];
  for (const language of LANGUAGES) {
    const target: Catalogue = merged[language];
    const reported = new Set<string>();
    for (const part of parts) {
      const source = part[language];
      for (const key of Object.keys(source)) {
        if (has(target, key)) {
          if (!reported.has(key)) {
            reported.add(key);
            errors.push({ code: "key-collision", key, language });
          }
        } else {
          target[key] = source[key] as Catalogue[string];
        }
      }
    }
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, catalogues: merged };
}

export function translate(catalogues: Catalogues, key: string, language: string): string {
  if (language !== "en" && language !== "bn") {
    throw new MissingTranslationError(key, language);
  }
  const catalogue = catalogues[language];
  if (!has(catalogue, key)) throw new MissingTranslationError(key, language);
  const entry = catalogue[key];
  const text = typeof entry === "string" ? entry : entry.text;
  if (typeof text !== "string" || !/\S/.test(text)) {
    throw new MissingTranslationError(key, language);
  }
  return text;
}

export function needsReviewKeys(catalogues: Catalogues, language: Language): string[] {
  const catalogue = catalogues[language];
  const keys: string[] = [];
  for (const key of Object.keys(catalogue)) {
    const entry = catalogue[key];
    if (typeof entry !== "string" && entry.review === "needs-review") keys.push(key);
  }
  // Default sort compares UTF-16 code units. Object keys are already unique.
  return keys.sort();
}

export const sharedCatalogues: Catalogues = {
  en: enJson as Catalogue,
  bn: bnJson as Catalogue,
};
