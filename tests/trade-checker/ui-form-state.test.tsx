import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { formReducer, initialForm } from "../../apps/trade-checker/ui/form-state";
import type { FormState } from "../../apps/trade-checker/ui/form-state";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import {
  DEFAULT_RISK_PERCENT,
  DEFAULT_THRESHOLDS,
  STARTING_EXAMPLE,
  STARTING_SHARES_OVERRIDE,
} from "../../apps/trade-checker/src/defaults";
import { DEFAULT_SETTINGS } from "../../apps/trade-checker/src/settings";

describe("starting values", () => {
  it("come from the Defaults_Module and start untouched", () => {
    const form = initialForm();
    expect(form.touched).toBe(false);
    expect(form.profile).toBe(STARTING_EXAMPLE.profile);
    expect(form.account).toBe(String(STARTING_EXAMPLE.account));
    expect(form.buyPrice).toBe(String(STARTING_EXAMPLE.buyPrice));
    expect(form.stop).toBe(String(STARTING_EXAMPLE.stop));
    expect(form.target).toBe(String(STARTING_EXAMPLE.target));
    expect(form.sharesOverride).toBe(String(STARTING_SHARES_OVERRIDE));
    expect(form.riskPercent).toBe(String(DEFAULT_RISK_PERCENT));
    expect(form.winRate).toBe("");
    expect(form.simWinRate).toBe("");
    expect(form.thresholds["risk-of-account"]).toBe(String(DEFAULT_THRESHOLDS["risk-of-account"]));
    expect(form.settings.indiaBrokerage).toBe(String(DEFAULT_SETTINGS.indiaBrokerage));
  });

  it("reads back as the starting numbers", () => {
    const raw = toRaw(initialForm());
    expect(raw.account).toBe(STARTING_EXAMPLE.account);
    expect(raw.buyPrice).toBe(STARTING_EXAMPLE.buyPrice);
    expect(raw.sharesOverride).toBe(STARTING_SHARES_OVERRIDE);
    expect(raw.winRate).toBeNull();
    expect(raw.settings).toEqual(DEFAULT_SETTINGS);
    expect(raw.thresholds).toEqual(DEFAULT_THRESHOLDS);
  });
});

describe("toRaw", () => {
  it("converts Bengali digits to 0-9 before checking", () => {
    // ২৫০০ is 2500, ৯৯.৫ is 99.5, ১২ is 12.
    const form: FormState = { ...initialForm(), account: "২৫০০", buyPrice: "৯৯.৫", sharesOverride: "১২" };
    const raw = toRaw(form);
    expect(raw.account).toBe(2500);
    expect(raw.buyPrice).toBe(99.5);
    expect(raw.sharesOverride).toBe(12);
  });

  it("gives NaN for an empty required field and null for an empty optional field", () => {
    const raw = toRaw({ ...initialForm(), account: "", stop: "  ", sharesOverride: "", winRate: "" });
    expect(Number.isNaN(raw.account as number)).toBe(true);
    expect(Number.isNaN(raw.stop as number)).toBe(true);
    expect(raw.sharesOverride).toBeNull();
    expect(raw.winRate).toBeNull();
  });

  it("gives NaN for text that is not a number, in both kinds of field", () => {
    const raw = toRaw({ ...initialForm(), target: "abc", winRate: "x1" });
    expect(Number.isNaN(raw.target as number)).toBe(true);
    expect(Number.isNaN(raw.winRate as number)).toBe(true);
  });
});

describe("touched", () => {
  it("is set by a typed value, a threshold, a setting, a slider move, and a market change", () => {
    const start = initialForm();
    expect(formReducer(start, { type: "edit", field: "account", text: "3000" }).touched).toBe(true);
    expect(formReducer(start, { type: "edit", field: "profile", text: "us-stock-etf" }).touched).toBe(true);
    expect(formReducer(start, { type: "edit-threshold", id: "risk-of-account", text: "3" }).touched).toBe(true);
    expect(formReducer(start, { type: "edit-setting", field: "usCommission", text: "1" }).touched).toBe(true);
    expect(formReducer(start, { type: "move-slider", field: "stop", text: "97" }).touched).toBe(true);
  });

  it("keeps the typed values when it turns on", () => {
    const next = formReducer(initialForm(), { type: "edit", field: "account", text: "3000" });
    expect(next.account).toBe("3000");
    expect(next.buyPrice).toBe(String(STARTING_EXAMPLE.buyPrice));
  });

  it("is not set by a language change", () => {
    const start = initialForm();
    expect(formReducer(start, { type: "language" })).toBe(start);
  });
});

describe("reset", () => {
  it("restores every input and clears touched", () => {
    let form = initialForm();
    form = formReducer(form, { type: "edit", field: "profile", text: "us-stock-etf" });
    form = formReducer(form, { type: "edit", field: "account", text: "1" });
    form = formReducer(form, { type: "edit", field: "sharesOverride", text: "" });
    form = formReducer(form, { type: "edit", field: "riskPercent", text: "5" });
    form = formReducer(form, { type: "edit", field: "winRate", text: "40" });
    form = formReducer(form, { type: "edit", field: "simWinRate", text: "55" });
    form = formReducer(form, { type: "edit-threshold", id: "cost-of-risk", text: "99" });
    form = formReducer(form, { type: "edit-setting", field: "indiaDpCharge", text: "0" });
    form = formReducer(form, { type: "move-slider", field: "target", text: "120" });
    expect(form).not.toEqual(initialForm());
    expect(formReducer(form, { type: "reset" })).toEqual(initialForm());
  });

  it("keeps the language, which is not part of the form", () => {
    const start = initialForm();
    expect("language" in start).toBe(false);
    const after = formReducer(formReducer(start, { type: "language" }), { type: "reset" });
    expect("language" in after).toBe(false);
  });
});

describe("createFormatter", () => {
  it("returns the plain display text for an empty set", () => {
    const fmt = createFormatter(new Set(), "hidden");
    expect(fmt(1002.2271, 2)).toBe(displayNumber(1002.2271, 2));
    expect(fmt(1002.2271, 2)).toBe("1002.23");
  });

  it("returns the hidden label when the display text is in the set", () => {
    const fmt = createFormatter(new Set(["1002.23"]), "hidden");
    expect(fmt(1002.2271, 2)).toBe("hidden");
    expect(fmt(5, 2)).toBe("5.00");
  });
});
