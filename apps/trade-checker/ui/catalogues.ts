import { mergeCatalogues, sharedCatalogues } from "skeleton";
import type { Catalogue, Catalogues } from "skeleton";
import enJson from "../i18n/en.json";
import bnJson from "../i18n/bn.json";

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

/** Shared catalogue plus the Trade checker catalogue. Throws at load on a key collision. */
export const STATIC_CATALOGUES: Catalogues = mergeOrThrow([sharedCatalogues, TRADE_CATALOGUES]);

/** Adds the run-time entries to the static catalogues. */
export function mergeWithRun(runEntries: Catalogues): ReturnType<typeof mergeCatalogues> {
  return mergeCatalogues([STATIC_CATALOGUES, runEntries]);
}
