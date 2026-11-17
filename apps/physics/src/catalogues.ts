import { createLessonEngine, mergeCatalogues } from "skeleton";
import type { Catalogue, Catalogues, Language, LessonConfig, LessonEngine } from "skeleton";
import enJson from "../i18n/en.json";
import bnJson from "../i18n/bn.json";

export const PHYSICS_CATALOGUES: Catalogues = {
  en: enJson as Catalogue,
  bn: bnJson as Catalogue,
};

/** Merges the catalogues. Throws an Error that names each colliding key and Language. */
export function mergeOrThrow(parts: Catalogues[]): Catalogues {
  const merged = mergeCatalogues(parts);
  if (merged.ok) return merged.catalogues;
  const lines = merged.errors.map((e) => `"${e.key}" (${e.language})`);
  throw new Error(`Catalogue key collision: ${lines.join(", ")}`);
}

/**
 * Creates the engine or throws an Error with the result code. For
 * `config-invalid` the message also lists each error path.
 */
export function createEngineOrThrow(
  lesson: LessonConfig,
  catalogues: Catalogues,
  language: Language,
): LessonEngine {
  const result = createLessonEngine(lesson, catalogues, language);
  if (result.ok) return result.engine;
  if (result.code === "config-invalid") {
    const paths = result.errors.map((e) => e.path);
    throw new Error(`Engine creation failed: ${result.code}: ${paths.join(", ")}`);
  }
  throw new Error(`Engine creation failed: ${result.code}`);
}
