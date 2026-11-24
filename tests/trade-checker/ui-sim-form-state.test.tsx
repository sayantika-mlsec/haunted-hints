import { describe, expect, it } from "vitest";
import { formReducer, initialForm } from "../../apps/trade-checker/ui/form-state";
import { toRaw } from "../../apps/trade-checker/ui/read-field";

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
    const changed = { ...base, simTrades: "999", simStreak: "1", seedCounter: 4 };
    expect(toRaw(changed)).toEqual(toRaw(base));
  });
});
