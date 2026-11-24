import { mergeCatalogues, sharedCatalogues } from "skeleton";
import type { Catalogue, Catalogues } from "skeleton";
import enJson from "../i18n/en.json";
import bnJson from "../i18n/bn.json";
import bnOverrides from "../i18n/bn-overrides.json";

const TRADE_CATALOGUES: Catalogues = {
  en: enJson as Catalogue,
  bn: bnJson as Catalogue,
};

function mergeOrThrow(parts: Catalogues[]): Catalogues {
  const merged = mergeCatalogues(parts);
  if (merged.ok) return merged.catalogues;
  const lines = merged.errors.map((e) => `"${e.key}" (${e.language})`);
  throw new Error(`Catalogue key collision: ${lines.join(", ")}`);
}

const MERGED_CATALOGUES: Catalogues = mergeOrThrow([sharedCatalogues, TRADE_CATALOGUES]);
/**
 * Shared catalogue plus the Trade checker catalogue, with the Bengali overrides applied
 * (the polite "apni" form for the learning panel). Throws at load on a key collision.
 */
export const STATIC_CATALOGUES: Catalogues = {
  ...MERGED_CATALOGUES,
  bn: { ...MERGED_CATALOGUES.bn, ...(bnOverrides as Catalogue) },
};

/** Adds the run-time entries to the static catalogues. */
export function mergeWithRun(runEntries: Catalogues): ReturnType<typeof mergeCatalogues> {
  return mergeCatalogues([STATIC_CATALOGUES, runEntries]);
}
