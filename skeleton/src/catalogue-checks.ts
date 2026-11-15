import type { Catalogue, Catalogues, Language, ProblemConfig } from "./types";

export type CatalogueErrorCode = "key-missing" | "review-status-missing" | "non-western-digit";

export interface CatalogueError {
  code: CatalogueErrorCode;
  key: string;
  language: Language;
}

export interface ParityResult {
  status: "ok" | "failed";
  /** Keys in `en` and absent from `bn`. Sorted by UTF-16 code units, each key once. */
  onlyInEn: string[];
  /** Keys in `bn` and absent from `en`. Sorted by UTF-16 code units, each key once. */
  onlyInBn: string[];
  errors: CatalogueError[];
}

const has = (obj: object, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(obj, key);

const BENGALI_DIGIT = /[\u09E6-\u09EF]/;

function entryText(entry: Catalogue[string]): unknown {
  return typeof entry === "string" ? entry : entry?.text;
}

// Default sort compares UTF-16 code units. Object keys are already unique.
const sortedKeys = (catalogue: Catalogue): string[] => Object.keys(catalogue).sort();

export function checkParity(catalogues: Catalogues): ParityResult {
  const en = catalogues.en;
  const bn = catalogues.bn;
  const onlyInEn = sortedKeys(en).filter((k) => !has(bn, k));
  const onlyInBn = sortedKeys(bn).filter((k) => !has(en, k));

  const errors: CatalogueError[] = [];
  for (const key of onlyInEn) errors.push({ code: "key-missing", key, language: "bn" });
  for (const key of onlyInBn) errors.push({ code: "key-missing", key, language: "en" });

  // English entries are exempt from the review rule.
  for (const key of sortedKeys(bn)) {
    const entry = bn[key];
    const review = typeof entry === "string" ? undefined : entry?.review;
    if (review !== "needs-review" && review !== "reviewed") {
      errors.push({ code: "review-status-missing", key, language: "bn" });
    }
  }

  for (const language of ["en", "bn"] as const) {
    const catalogue = catalogues[language];
    for (const key of sortedKeys(catalogue)) {
      const text = entryText(catalogue[key]);
      if (typeof text === "string" && BENGALI_DIGIT.test(text)) {
        errors.push({ code: "non-western-digit", key, language });
      }
    }
  }

  return { status: errors.length === 0 ? "ok" : "failed", onlyInEn, onlyInBn, errors };
}

export function checkMisconceptionKeys(
  problem: ProblemConfig,
  catalogues: Catalogues,
): CatalogueError[] {
  const errors: CatalogueError[] = [];
  const reported = new Set<string>();
  for (const step of problem.steps) {
    for (const check of step.misconceptions) {
      for (const key of [check.nameKey, check.reasonKey]) {
        for (const language of ["en", "bn"] as const) {
          const catalogue = catalogues[language];
          const text = has(catalogue, key) ? entryText(catalogue[key]) : undefined;
          const usable = typeof text === "string" && /\S/.test(text);
          const id = `${language}\u0000${key}`;
          if (!usable && !reported.has(id)) {
            reported.add(id);
            errors.push({ code: "key-missing", key, language });
          }
        }
      }
    }
  }
  return errors;
}
