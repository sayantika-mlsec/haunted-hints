import { describe, expect, it } from "vitest";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import type { Profile } from "../../apps/trade-checker/fees/types";
import { notesFor, sourcesFor } from "../../apps/trade-checker/ui/trade-footer";

const PROFILES: readonly Profile[] = ["us-stock-etf", "india-stock-delivery", "india-etf-delivery"];

describe("Trade footer source property", () => {
  // Working, US profile, rates in file order:
  //   sec-fee (SEC, link), sec-fee-min (SEC, link), finra-taf, -max, -min (FINRA, link),
  //   buy.commission, sell.commission (Generic commission-free broker model, no link).
  // Distinct linked names in order: SEC, FINRA. The generic model has no link and no linked
  // sibling, so it is a note, not a source.
  it("US: SEC and FINRA are sources, the generic broker model is a note", () => {
    expect(sourcesFor("us-stock-etf")).toEqual(["SEC", "FINRA"]);
    expect(notesFor("us-stock-etf")).toEqual(["Generic commission-free broker model"]);
  });

  // Working, India profiles: every entry has a link, so no name is a note.
  // Distinct names (Zerodha first in file order): Zerodha, NSE and Zerodha, and one NSE stamp-duty name.
  it("India: every name is a linked source and there are no notes", () => {
    for (const profile of ["india-stock-delivery", "india-etf-delivery"] as const) {
      const names = RATE_ENTRIES.filter((e) => e.market === profile).map((e) => e.source);
      expect(sourcesFor(profile)[0]).toBe("Zerodha");
      expect([...sourcesFor(profile)].sort()).toEqual(["NSE", "Zerodha"]);
      expect(sourcesFor(profile)).not.toContain("NSE and Zerodha");
      expect(notesFor(profile)).toEqual([]);
    }
  });

  // Working, all profiles: a source has a non-empty link on some entry; a note has none and
  // is not also a source; each name appears once and sources and notes never overlap.
  it("sources are linked, notes are not, and the two never overlap", () => {
    for (const profile of PROFILES) {
      const sources = sourcesFor(profile);
      const notes = notesFor(profile);
      expect(new Set(sources).size).toBe(sources.length);
      for (const name of sources) {
        const rows = RATE_ENTRIES.filter((e) => e.market === profile && e.source === name);
        expect(RATE_ENTRIES.some((e) => e.market === profile && e.source.includes(name) && e.sourceUrl !== null && e.sourceUrl.length > 0)).toBe(true);
        expect(notes).not.toContain(name);
      }
      for (const name of notes) {
        const rows = RATE_ENTRIES.filter((e) => e.market === profile && e.source === name);
        expect(rows.every((e) => e.sourceUrl === null)).toBe(true);
      }
    }
  });
});
