// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { createFormatter } from "../../apps/trade-checker/ui/display";
import { VerdictCard } from "../../apps/trade-checker/ui/verdict-card";
import type { WarningResult } from "../../apps/trade-checker/src/warnings";
import { WARNING_IDS } from "../../apps/trade-checker/src/trade-types";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

afterEach(cleanup);

const t = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);

/** Five results with the first `fired` of them fired. */
function results(fired: number): WarningResult[] {
  return WARNING_IDS.map((id, i) => ({ id, fired: i < fired, observed: 3, threshold: 2 }) as WarningResult);
}

function lines(language: Language, fired: number, tooTight = false): string[] {
  const fmt = createFormatter(new Set(), "Hidden");
  render(<VerdictCard warnings={results(fired)} fmt={fmt} stopTooTight={tooTight} t={(key) => t(key, language)} />);
  return Array.from(document.querySelectorAll(".trade-verdict > p.trade-verdict-line")).map((p) => p.textContent ?? "");
}

describe("the verdict line on two lines", () => {
  it("shows the fired count and the passed count as two separate paragraphs", () => {
    // Two fired of five: "Warnings fired: 2" and "Checks passed: 3".
    expect(lines("en", 2)).toEqual(["Warnings fired: 2", "Checks passed: 3"]);
  });

  it("counts only the three shown checks while the stop is too tight", () => {
    // Reward and cost-of-risk are not shown: three shown, one fired, two passed.
    expect(lines("en", 1, true)).toEqual(["Warnings fired: 1", "Checks passed: 2"]);
  });

  it("shows the Bengali lines with Western digits", () => {
    expect(lines("bn", 2)).toEqual([t("trade.verdict.fired", "bn").replace("{fired}", "2"), t("trade.verdict.passed", "bn").replace("{passed}", "3")]);
  });
  it("ends each line on the number, with no full stop or danda, in both languages", () => {
    // Hand-worked: two fired of five gives "2" and "3", so each line ends on its digit.
    expect(lines("en", 2).every((line) => /\d$/.test(line))).toBe(true);
    cleanup();
    expect(lines("bn", 2)).toEqual(["সতর্কতা এসেছে: 2", "পরীক্ষা পাস করেছে: 3"]);
  });
});

describe("the verdict line style", () => {
  const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
  const blocks = cssBlocks(css);
  it("keeps the eyebrow style and makes each count a block that wraps", () => {
    const eyebrow = new Map(declarationsOf(blocks.find((b) => b.selector === ".trade-verdict" && b.media === null)!.body));
    expect(eyebrow.get("font-size")).toBe("0.8125rem");
    expect(eyebrow.get("text-transform")).toBe("uppercase");
    expect(eyebrow.get("letter-spacing")).toBe("0.4px");
    expect(eyebrow.get("color")).toBe("var(--hh-color-warm)");
    const line = new Map(declarationsOf(blocks.find((b) => b.selector === ".trade-verdict > .trade-verdict-line")!.body));
    expect(line.get("display")).toBe("block");
    expect(line.get("overflow-wrap")).toBe("anywhere");
  });
});
