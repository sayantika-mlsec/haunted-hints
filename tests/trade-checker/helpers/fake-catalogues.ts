import { ENGINE_MESSAGE_KEYS } from "skeleton";
import type { Catalogues } from "skeleton";
import { SCOPE_NOTE_KEY } from "../../../apps/trade-checker/src/keys";

// Test-only. Builds catalogues from a key list so learn tests do not need the
// Content_Pack. Never shipped.

/**
 * `placeholders` maps a key to the `{name}` values its text must hold.
 * Each text is the key itself plus one `{name}` per required name, so the
 * texts are non-blank and every placeholder is present.
 */
export function fakeCatalogues(
  keys: readonly string[],
  placeholders: Readonly<Record<string, readonly string[]>> = {},
): Catalogues {
  const all = [...new Set([...keys, ...ENGINE_MESSAGE_KEYS, SCOPE_NOTE_KEY])];
  const build = (tag: string): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const key of all) {
      const names = placeholders[key] ?? [];
      out[key] = [`${tag}:${key}`, ...names.map((n) => `{${n}}`)].join(" ");
    }
    return out;
  };
  return { en: build("en"), bn: build("bn") };
}
