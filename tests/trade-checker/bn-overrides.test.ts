import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { sharedCatalogues } from "skeleton";
import type { Catalogue, CatalogueEntry } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";

const URL_OVERRIDES = new URL("../../apps/trade-checker/i18n/bn-overrides.json", import.meta.url);
const OVERRIDES = JSON.parse(readFileSync(fileURLToPath(URL_OVERRIDES), "utf8")) as Catalogue;
const KEYS = Object.keys(OVERRIDES);
const FORBIDDEN = /করো|তোম|তুমি|দেখো|লেখো|যাও|নাও/;

function textOf(entry: CatalogueEntry | undefined, label: string): string {
  if (entry === undefined) throw new Error(`missing ${label}`);
  return typeof entry === "string" ? entry : entry.text;
}
function placeholders(text: string): string[] {
  const names = new Set<string>();
  for (const match of text.matchAll(/\{([^{}]*)\}/g)) names.add(match[1] ?? "");
  return [...names].sort();
}

describe("trade checker Bengali overrides", () => {
  it("has exactly ten keys", () => {
    expect(KEYS).toHaveLength(10);
  });
  it("every override has needs-review status", () => {
    for (const key of KEYS) expect(OVERRIDES[key]).toMatchObject({ review: "needs-review" });
  });
  it("every override key exists in the shared Bengali catalogue", () => {
    for (const key of KEYS) expect(sharedCatalogues.bn[key], key).toBeDefined();
  });
  it("each override has the same {name} placeholders as the shared text", () => {
    // None of the ten shared texts has a placeholder, so both sets are empty.
    for (const key of KEYS) {
      const shared = textOf(sharedCatalogues.bn[key], `shared ${key}`);
      const over = textOf(OVERRIDES[key], `override ${key}`);
      expect(placeholders(over), key).toEqual(placeholders(shared));
    }
  });
  it("no override text uses the informal forms", () => {
    for (const key of KEYS) expect(textOf(OVERRIDES[key], key), key).not.toMatch(FORBIDDEN);
  });
  it("the final Bengali catalogue returns the override text", () => {
    for (const key of KEYS) {
      expect(STATIC_CATALOGUES.bn[key], key).toEqual(OVERRIDES[key]);
    }
    expect(textOf(STATIC_CATALOGUES.bn["ui.phase.predict.title"], "predict")).toBe("অনুমান করুন");
    expect(textOf(STATIC_CATALOGUES.bn["ui.practise.advance"], "advance")).toBe("এগিয়ে যান");
  });
  it("English is untouched", () => {
    expect(STATIC_CATALOGUES.en["ui.phase.predict.title"]).toEqual(
      sharedCatalogues.en["ui.phase.predict.title"],
    );
  });
});
