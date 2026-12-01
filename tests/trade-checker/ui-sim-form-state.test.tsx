import { describe, expect, it } from "vitest";
import { formReducer, initialForm } from "../../apps/trade-checker/ui/form-state";
import { toRaw, toSimRaw } from "../../apps/trade-checker/ui/read-field";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";

describe("simulator win rate field", () => {
  it("starts empty and is set by an edit that marks the form touched", () => {
    expect(initialForm().simWinRate).toBe("");
    const next = formReducer(initialForm(), { type: "edit", field: "simWinRate", text: "40" });
    expect(next.simWinRate).toBe("40");
    expect(next.winRate).toBe("");
    expect(next.touched).toBe(true);
  });

  it("reset clears it", () => {
    const edited = formReducer(initialForm(), { type: "edit", field: "simWinRate", text: "40" });
    expect(formReducer(edited, { type: "reset" }).simWinRate).toBe("");
  });

  it("keeps the two win rates apart in both directions", () => {
    // Edge box 30 and Simulate box 55: toRaw reads 30, toSimRaw reads 55. Editing one leaves the other.
    let form = formReducer(initialForm(), { type: "edit", field: "winRate", text: "30" });
    form = formReducer(form, { type: "edit", field: "simWinRate", text: "55" });
    expect(toRaw(form).winRate).toBe(30);
    expect(toSimRaw(form).winRate).toBe(55);
    const edgeEdited = formReducer(form, { type: "edit", field: "winRate", text: "10" });
    expect(toSimRaw(edgeEdited).winRate).toBe(55);
    const simEdited = formReducer(form, { type: "edit", field: "simWinRate", text: "70" });
    expect(toRaw(simEdited).winRate).toBe(30);
  });

  it("reads empty as null, Bengali digits as numbers, and judges it by the existing check", () => {
    expect(toSimRaw(initialForm()).winRate).toBeNull();
    // ৪০ is 40.
    expect(toSimRaw({ ...initialForm(), simWinRate: "৪০" }).winRate).toBe(40);
    const bad = analyseTrade(toSimRaw({ ...initialForm(), simWinRate: "150" }));
    expect(bad.kind).toBe("ready");
    if (bad.kind === "ready") expect(bad.winRateError).toEqual({ code: "win-rate-invalid", path: "$.winRate" });
    const good = analyseTrade(toSimRaw({ ...initialForm(), simWinRate: "40" }));
    if (good.kind === "ready") expect(good.winRateError).toBeNull();
  });
});

describe("simulator form state", () => {
  it("starts with 100, 5 and counter 0", () => {
    const form = initialForm();
    expect(form.simTrades).toBe("100");
    expect(form.simStreak).toBe("5");
    expect(form.seedCounter).toBe(0);
  });

  it("an edit of each text sets touched", () => {
    for (const field of ["simTrades", "simStreak"] as const) {
      const next = formReducer(initialForm(), { type: "edit", field, text: "7" });
      expect(next[field]).toBe("7");
      expect(next.touched).toBe(true);
    }
  });

  it("run-again adds 1 and leaves touched as it was", () => {
    const fresh = formReducer(initialForm(), { type: "run-again" });
    expect(fresh.seedCounter).toBe(1);
    expect(fresh.touched).toBe(false);
    const edited = formReducer(formReducer(initialForm(), { type: "edit", field: "stop", text: "90" }), { type: "run-again" });
    expect(edited.seedCounter).toBe(1);
    expect(edited.touched).toBe(true);
  });

  it("reset restores both texts and the counter", () => {
    let form = formReducer(initialForm(), { type: "edit", field: "simTrades", text: "9" });
    form = formReducer(form, { type: "edit", field: "simStreak", text: "3" });
    form = formReducer(form, { type: "run-again" });
    expect(formReducer(form, { type: "reset" })).toEqual(initialForm());
  });

  it("a language change keeps the counter and both texts", () => {
    let form = formReducer(initialForm(), { type: "edit", field: "simTrades", text: "9" });
    form = formReducer(form, { type: "edit", field: "simStreak", text: "3" });
    form = formReducer(form, { type: "run-again" });
    const next = formReducer(form, { type: "language" });
    expect(next.simTrades).toBe("9");
    expect(next.simStreak).toBe("3");
    expect(next.seedCounter).toBe(1);
  });

  it("toRaw ignores the new fields", () => {
    const base = initialForm();
    const changed = { ...base, simTrades: "999", simStreak: "1", seedCounter: 4, simWinRate: "60" };
    expect(toRaw(changed)).toEqual(toRaw(base));
  });
});
