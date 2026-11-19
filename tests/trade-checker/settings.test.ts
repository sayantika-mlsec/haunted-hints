import { describe, expect, it } from "vitest";
import { rateOf } from "../../apps/trade-checker/src/rate-lookup";
import {
  checkSettings,
  DEFAULT_SETTINGS,
  SETTING_FIELDS,
  SETTING_GROUPS,
} from "../../apps/trade-checker/src/settings";

const GOOD = { indiaBrokerage: 0, indiaDpCharge: 0, usCommission: 0 };

describe("setting groups", () => {
  it("lists the fields in the fixed order", () => {
    expect([...SETTING_FIELDS]).toEqual(["indiaBrokerage", "indiaDpCharge", "usCommission"]);
  });

  it("holds the same value in every entry of each group", () => {
    for (const field of SETTING_FIELDS) {
      const ids = SETTING_GROUPS[field];
      expect(ids.length).toBeGreaterThan(0);
      const first = rateOf(ids[0]).value;
      for (const id of ids) {
        expect(rateOf(id).value).toBe(first);
      }
    }
  });

  it("sets each default to the value of its group read from the rate file", () => {
    for (const field of SETTING_FIELDS) {
      expect(DEFAULT_SETTINGS[field]).toBe(rateOf(SETTING_GROUPS[field][0]).value);
    }
  });
});

describe("checkSettings", () => {
  it("returns no errors for a valid object with zero values", () => {
    expect(checkSettings(GOOD)).toEqual([]);
  });

  it("returns no errors for the default settings", () => {
    expect(checkSettings(DEFAULT_SETTINGS)).toEqual([]);
  });

  it("gives one settings error at the settings path for a value that is not an object", () => {
    for (const bad of [null, undefined, 5, "text", [GOOD]]) {
      expect(checkSettings(bad)).toEqual([{ code: "settings-invalid", path: "$.settings" }]);
    }
  });

  it("gives a setting error at the field path for a missing field", () => {
    for (const field of SETTING_FIELDS) {
      const partial: Record<string, number> = { ...GOOD };
      delete partial[field];
      expect(checkSettings(partial)).toEqual([
        { code: "setting-invalid", path: "$.settings." + field },
      ]);
    }
  });

  it("gives a setting error for NaN, Infinity, a string and a negative number", () => {
    for (const field of SETTING_FIELDS) {
      for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, "text", -1]) {
        expect(checkSettings({ ...GOOD, [field]: bad })).toEqual([
          { code: "setting-invalid", path: "$.settings." + field },
        ]);
      }
    }
  });

  it("lists several bad fields in field order", () => {
    // First field missing, third negative: the list is the first field, then the third.
    expect(checkSettings({ indiaDpCharge: 0, usCommission: -1 })).toEqual([
      { code: "setting-invalid", path: "$.settings.indiaBrokerage" },
      { code: "setting-invalid", path: "$.settings.usCommission" },
    ]);
    // Key order in the object does not change the result order.
    expect(checkSettings({ usCommission: "x", indiaDpCharge: Number.NaN, indiaBrokerage: -1 }).map((e) => e.path)).toEqual([
      "$.settings.indiaBrokerage",
      "$.settings.indiaDpCharge",
      "$.settings.usCommission",
    ]);
  });
});
