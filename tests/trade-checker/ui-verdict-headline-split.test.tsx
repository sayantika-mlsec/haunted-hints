// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { VerdictCard, splitHeadline } from "../../apps/trade-checker/ui/verdict-card";
import type { WarningResult } from "../../apps/trade-checker/src/warnings";
import { WARNING_IDS } from "../../apps/trade-checker/src/trade-types";

afterEach(cleanup);

describe("splitHeadline", () => {
  it("splits an English sentence after the first full stop and drops both final full stops", () => {
    // "A one. B two." splits at ". " into "A one" and "B two".
    expect(splitHeadline("This trade risks 5.00% of the account. Warning limit: 2.00%.")).toEqual({
      first: "This trade risks 5.00% of the account",
      rest: "Warning limit: 2.00%",
    });
  });

  it("splits a Bengali sentence after the first danda and drops both final dandas", () => {
    expect(splitHeadline("এই ট্রেডে অ্যাকাউন্টের 2.40% ঝুঁকি আছে। সতর্কতার সীমা: 2.00%।")).toEqual({
      first: "এই ট্রেডে অ্যাকাউন্টের 2.40% ঝুঁকি আছে",
      rest: "সতর্কতার সীমা: 2.00%",
    });
  });

  it("never splits inside a decimal number", () => {
    // "2.40" has no space after its full stop, so the first split point is the one after "account".
    const { first, rest } = splitHeadline("Risk is 2.40% of 1.50 times the account. Limit: 2.00%.");
    expect(first).toBe("Risk is 2.40% of 1.50 times the account");
    expect(rest).toBe("Limit: 2.00%");
  });

  it("shows a sentence with no break as one line, without its final full stop", () => {
    expect(splitHeadline("Risk is 2.40% of the account.")).toEqual({ first: "Risk is 2.40% of the account", rest: null });
    expect(splitHeadline("ঝুঁকি 2.40%।")).toEqual({ first: "ঝুঁকি 2.40%", rest: null });
  });
});

describe("the verdict card headline", () => {
  const t = (key: string, language: Language): string => translate(STATIC_CATALOGUES, key, language);
  const fmt = (n: number): string => n.toFixed(2);

  for (const language of ["en", "bn"] as const) {
    it("renders two lines in " + language + " with no final full stop or danda on either", () => {
      const warnings: WarningResult[] = WARNING_IDS.map((id) => ({ id, fired: id === "risk-of-account", observed: 2.4, threshold: 2 }));
      render(<VerdictCard warnings={warnings} fmt={fmt} t={(key) => t(key, language)} />);
      const first = document.querySelector(".trade-verdict-headline-first")?.textContent ?? "";
      const rest = document.querySelector(".trade-verdict-headline-rest")?.textContent ?? "";
      expect(first).toContain("2.40");
      expect(rest).toContain("2.00");
      for (const line of [first, rest]) expect(line).not.toMatch(/[.।]$/u);
    });
  }
});
