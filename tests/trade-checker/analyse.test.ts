import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { displayNumber } from "skeleton";
import { analyseTrade, type Analysis } from "../../apps/trade-checker/src/analyse";
import {
  DEFAULT_RISK_PERCENT,
  DEFAULT_THRESHOLDS,
  STARTING_EXAMPLE,
  STARTING_SHARES_OVERRIDE,
} from "../../apps/trade-checker/src/defaults";
import * as publicApi from "../../apps/trade-checker/src/index";
import { DEFAULT_SETTINGS } from "../../apps/trade-checker/src/settings";
import { WARNING_IDS, type RawTradeInput } from "../../apps/trade-checker/src/trade-types";

function startingRaw(patch: Partial<RawTradeInput> = {}): RawTradeInput {
  return {
    ...STARTING_EXAMPLE,
    settings: DEFAULT_SETTINGS,
    riskPercent: DEFAULT_RISK_PERCENT,
    thresholds: DEFAULT_THRESHOLDS,
    sharesOverride: STARTING_SHARES_OVERRIDE,
    winRate: null,
    ...patch,
  };
}

function ready(a: Analysis) {
  if (a.kind !== "ready") throw new Error("expected ready, got " + a.kind);
  return a;
}

const money = (x: number): string => displayNumber(x, 2);

describe("analyseTrade, the Starting_Example", () => {
  // Working (India stock delivery, brokerage 0, DP charge 15.34, account 2,000,
  // buy 100, stop 96, target 104, shares 12 by override):
  //   Shares: the formula gives floor(2,000 x 1% / (100 x 4)) = 5, so the override sets 12.
  //     Affordable limit floor(2,000 / 100) = 20; 12 x 100 = 1,200 is at most the account.
  //   1R = 12 x (100 - 96) = 48. Gross target profit = 12 x (104 - 100) = 48.
  //   Cost at target (sell 12 x 104 = 1,248): STT 1.2 + 1.248 = 2.448; exchange (1,200 + 1,248) x 0.00307% = 0.0751536;
  //     SEBI 2,448 x 0.0001% = 0.002448; GST 18% x 0.0776016 = 0.013968288; stamp 1,200 x 0.015% = 0.18;
  //     DP 15.34; total 18.059569888.
  //   Cost at stop (sell 12 x 96 = 1,152): STT 1.2 + 1.152 = 2.352; exchange 2,352 x 0.00307% = 0.0722064;
  //     SEBI 0.002352; GST 18% x 0.0745584 = 0.013420512; stamp 0.18; DP 15.34; total 17.959978912.
  //   Net target profit 48 - 18.059569888 = 29.940430112; R = 0.62375896.
  //   Warning 1: 48 / 2,000 = 2.40%, above 2.
  //   Warning 2: 18.059569888 / 48 = 37.62%, above 20.
  //   Warning 3: R = 0.62, below 2.
  //   Warning 4: 1,200 / 2,000 = 60.00%, above 50.
  //   Warning 5: 17.959978912 / 48 = 37.42%, above 25.
  it("gives the hand-worked amounts and fires all five Warnings", () => {
    const a = ready(analyseTrade(startingRaw()));
    expect(a.position.shares).toBe(12);
    expect(money(a.position.priceRisk)).toBe("48.00");
    expect(money(a.position.grossTargetProfit)).toBe("48.00");
    expect(money(a.position.atTarget.roundTripTotal)).toBe("18.06");
    expect(money(a.position.atStop.roundTripTotal)).toBe("17.96");
    expect(money(a.position.netTargetProfit)).toBe("29.94");
    expect(displayNumber(a.position.rMultiple, 2)).toBe("0.62");

    const shown = a.warnings.map((w) => w.observed);
    expect(a.warnings.map((w) => w.id)).toEqual([...WARNING_IDS]);
    expect(a.warnings.every((w) => w.fired)).toBe(true);
    expect(money(shown[0])).toBe("2.40");
    expect(money(shown[1])).toBe("37.62");
    expect(money(shown[2])).toBe("0.62");
    expect(money(shown[3])).toBe("60.00");
    expect(money(shown[4])).toBe("37.42");
    expect(a.winRateError).toBeNull();
    expect(a.edge.status).toBe("empty");
  });
});

describe("analyseTrade, win rate", () => {
  it("keeps outputs and Warnings when only the win rate is bad", () => {
    const a = ready(analyseTrade(startingRaw({ winRate: 150 })));
    expect(a.winRateError).toEqual({ code: "win-rate-invalid", path: "$.winRate" });
    expect(a.edge.status).toBe("empty");
    expect(a.warnings.every((w) => w.fired)).toBe(true);
    expect(money(a.position.netTargetProfit)).toBe("29.94");
  });

  it("gives invalid when the win rate and another field are bad", () => {
    const a = analyseTrade(startingRaw({ winRate: 150, account: -1 }));
    expect(a.kind).toBe("invalid");
  });
});

describe("analyseTrade, other outcomes", () => {
  it("gives invalid for a bad field", () => {
    const a = analyseTrade(startingRaw({ buyPrice: 0 }));
    expect(a.kind).toBe("invalid");
    if (a.kind === "invalid") expect(a.errors[0].path).toBe("$.buyPrice");
  });

  it("gives zero-shares when the formula gives zero", () => {
    // Working: risk amount 2,000 x 1% = 20; with stop 10 the loss per share is 100 - 10 = 90,
    // riskShares = floor(20 / 90) = 0, so Shares is 0. Affordable limit floor(2,000 / 100) = 20, not zero.
    const a = analyseTrade(startingRaw({ stop: 10, sharesOverride: null }));
    expect(a.kind).toBe("zero-shares");
    if (a.kind === "zero-shares") expect(a.view.causes).toEqual(["risk"]);
  });

  it("gives equal results for equal arguments", () => {
    expect(analyseTrade(startingRaw())).toEqual(analyseTrade(startingRaw()));
  });
});

describe("public exports", () => {
  it("exports the Trade_Logic names and hides the internal helpers", () => {
    for (const name of ["analyseTrade", "checkTrade", "ruleKey", "TRADE_UI_KEYS", "CURRENCY_SYMBOL", "CURRENCY_KEY"]) {
      expect(publicApi).toHaveProperty(name);
    }
    for (const name of ["secFeeDollars", "toDecimal", "floorDivide", "floorCents", "compareDecimal", "STARTING_EXAMPLE"]) {
      expect(publicApi).not.toHaveProperty(name);
    }
  });
});

const thisFile = fileURLToPath(new URL(import.meta.url)).replace(/\\/g, "/");
const repoRoot = thisFile.slice(0, thisFile.lastIndexOf("/tests/") + 1);

function sourceFiles(dir: string): string[] {
  return (readdirSync(dir, { recursive: true }) as string[])
    .map((rel) => String(rel).replace(/\\/g, "/"))
    .filter((rel) => /\.tsx?$/.test(rel))
    .map((rel) => `${dir}${rel}`);
}

describe("STARTING_EXAMPLE use (Requirement 15.7)", () => {
  it("is read by no Trade_Logic file except defaults.ts", () => {
    const files = sourceFiles(`${repoRoot}apps/trade-checker/src/`);
    expect(files.length).toBeGreaterThan(0);
    const readers = files
      .filter((f) => !f.endsWith("defaults.ts"))
      .filter((f) => readFileSync(f, "utf8").includes("STARTING_EXAMPLE"));
    expect(readers).toEqual([]);
  });
});
