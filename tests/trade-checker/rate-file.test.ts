import { describe, expect, it } from "vitest";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import { PROFILES, SIDES } from "../../apps/trade-checker/fees/types";

const UNITS: readonly string[] = [
  "percent-of-value",
  "percent-of-charges",
  "inr-per-order",
  "inr-per-sale",
  "usd-per-order",
  "usd-per-million-value",
  "usd-per-share",
  "usd-per-trade",
];
const STATUSES: readonly string[] = ["confirmed", "partly-confirmed", "assumed"];
const SLUGS: readonly string[] = [
  "brokerage",
  "stt",
  "exchange-txn",
  "sebi-fee",
  "gst",
  "stamp-duty",
  "dp-charge",
  "sec-fee",
  "sec-fee-min",
  "finra-taf",
  "finra-taf-max",
  "finra-taf-min",
  "commission",
];
const FIELDS = ["id", "value", "unit", "market", "side", "status", "source", "sourceUrl", "verifiedOn"];
const CHECKED_ON = "2026-11-19";
const ENTRY_COUNT = 31;

const entries = RATE_ENTRIES as unknown as readonly Record<string, unknown>[];
const byId = (id: string): Record<string, unknown> => {
  const found = entries.find((e) => e["id"] === id);
  if (found === undefined) throw new Error(`missing:${id}`);
  return found;
};

// Number of digits after the decimal point, read from the decimal text.
function fractionDigits(value: unknown): number {
  const text = String(value);
  expect(text.includes("e")).toBe(false);
  return (text.split(".")[1] ?? "").length;
}

describe("Rate_File structure", () => {
  it("holds the expected number of entries", () => {
    expect(entries.length).toBe(ENTRY_COUNT);
  });

  it("gives every entry the nine fields with the right types", () => {
    for (const e of entries) {
      expect(Object.keys(e).sort(), String(e["id"])).toEqual([...FIELDS].sort());
      expect(typeof e["id"]).toBe("string");
      expect(typeof e["value"]).toBe("number");
      expect(typeof e["unit"]).toBe("string");
      expect(typeof e["market"]).toBe("string");
      expect(typeof e["side"]).toBe("string");
      expect(typeof e["status"]).toBe("string");
      expect(typeof e["source"]).toBe("string");
      expect(typeof e["verifiedOn"]).toBe("string");
      expect(e["sourceUrl"] === null || Array.isArray(e["sourceUrl"]), String(e["id"])).toBe(true);
    }
  });

  it("has unique non-empty ids", () => {
    const ids = entries.map((e) => e["id"] as string);
    for (const id of ids) expect(id.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has a finite value of zero or above", () => {
    for (const e of entries) {
      const v = e["value"] as number;
      expect(v - v, String(e["id"])).toBe(0);
      expect(v >= 0, String(e["id"])).toBe(true);
    }
  });

  it("uses a known unit, market, side and status", () => {
    for (const e of entries) {
      expect(UNITS, String(e["id"])).toContain(e["unit"]);
      expect(PROFILES as readonly unknown[], String(e["id"])).toContain(e["market"]);
      expect(SIDES as readonly unknown[], String(e["id"])).toContain(e["side"]);
      expect(STATUSES, String(e["id"])).toContain(e["status"]);
    }
  });

  it("names a source and a check date on every entry", () => {
    for (const e of entries) {
      expect((e["source"] as string).length, String(e["id"])).toBeGreaterThan(0);
      expect(e["verifiedOn"], String(e["id"])).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(e["verifiedOn"], String(e["id"])).toBe(CHECKED_ON);
    }
  });

  it("builds each id from market, side and a known slug", () => {
    for (const e of entries) {
      const parts = (e["id"] as string).split(".");
      expect(parts.length, String(e["id"])).toBe(3);
      expect(parts[0]).toBe(e["market"]);
      expect(parts[1]).toBe(e["side"]);
      expect(SLUGS).toContain(parts[2]);
    }
  });
});

describe("Rate_File sources", () => {
  it("holds null or a non-empty list of https addresses", () => {
    for (const e of entries) {
      const urls = e["sourceUrl"];
      if (urls === null) continue;
      const list = urls as readonly unknown[];
      expect(list.length, String(e["id"])).toBeGreaterThan(0);
      for (const u of list) {
        expect(typeof u).toBe("string");
        expect((u as string).startsWith("https://"), String(e["id"])).toBe(true);
      }
    }
  });

  it("uses null only on the two US commission entries", () => {
    const nullIds = entries.filter((e) => e["sourceUrl"] === null).map((e) => e["id"]);
    expect(nullIds).toEqual(["us-stock-etf.buy.commission", "us-stock-etf.sell.commission"]);
  });

  it("holds two addresses on each exchange transaction entry", () => {
    const rows = entries.filter((e) => (e["id"] as string).endsWith(".exchange-txn"));
    expect(rows.length).toBeGreaterThan(0);
    for (const e of rows) expect((e["sourceUrl"] as readonly string[]).length, String(e["id"])).toBe(2);
  });
});

describe("Rate_File has no placeholder", () => {
  it("has no unverified status and only numeric values", () => {
    for (const e of entries) {
      expect(e["status"], String(e["id"])).not.toBe("unverified");
      expect(typeof e["value"], String(e["id"])).toBe("number");
      expect(e["value"], String(e["id"])).not.toBeNull();
    }
  });
});

describe("Rate_File US fee limits", () => {
  it("holds the SEC minimum and the FINRA minimum and maximum as whole cents", () => {
    // A value is a whole number of cents when its decimal text has at most two fraction digits.
    for (const id of ["us-stock-etf.sell.sec-fee-min", "us-stock-etf.sell.finra-taf-min", "us-stock-etf.sell.finra-taf-max"]) {
      expect(fractionDigits(byId(id)["value"]), id).toBeLessThanOrEqual(2);
    }
  });

  it("keeps the FINRA minimum at or below the maximum", () => {
    const min = byId("us-stock-etf.sell.finra-taf-min")["value"] as number;
    const max = byId("us-stock-etf.sell.finra-taf-max")["value"] as number;
    expect(min <= max).toBe(true);
  });
});

describe("Rate_File absent entries", () => {
  it("has no sell-side stamp duty, no US buy-side SEC fee and no US buy-side FINRA fee", () => {
    const ids = entries.map((e) => e["id"] as string);
    expect(ids.filter((id) => /\.sell\.stamp-duty$/.test(id))).toEqual([]);
    expect(ids.filter((id) => /^us-stock-etf\.buy\.(sec|finra)/.test(id))).toEqual([]);
  });
});
