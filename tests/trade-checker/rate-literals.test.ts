import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import { strip, walkFiles } from "../helpers/scan";
import {
  BAD_NUMBERS,
  BUY_NUMERATORS,
  PRICE_DIVISOR,
  SELL_NUMERATORS,
  SETTINGS_ROWS,
  SETTING_DIVISOR,
  SHARE_COUNTS,
  gridPrice,
  gridSettings,
} from "./helpers/grids";

// Rate_Literal_Scan: a rate value may be written as a number only in
// fees/rates.ts (and in the one table test). Comments and string bodies are
// removed before the scan.

// The scale constant of the Rounding_Module (cents per dollar) and the
// literals 0 and 1 are never reported.
const SCALE_CONSTANT = 100;
const EXEMPT_VALUES: readonly number[] = [0, 1, SCALE_CONSTANT];

const RATE_VALUES: readonly number[] = [...new Set(RATE_ENTRIES.map((e) => e.value as number))].filter(
  (v) => !EXEMPT_VALUES.includes(v),
);

const NUMBER_TOKEN = /(?<![\w$.])(?:\d[\d_]*(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?n?(?![\w$])/g;

/** Reports "<path>:<line>: <value>" for each numeric literal equal to a rate value. */
function scanRateLiterals(path: string, text: string, values: readonly number[]): string[] {
  const { code, strings } = strip(text);
  // Each string marker becomes an empty string plus the newlines the body held, so line numbers stay right.
  const plain = code.replace(/"§(\d+)"/g, (_m, n: string) => `""${"\n".repeat((strings[Number(n)] ?? "").split("\n").length - 1)}`);
  const found: string[] = [];
  for (const m of plain.matchAll(NUMBER_TOKEN)) {
    const token = (m[0] ?? "").replace(/_/g, "").replace(/n$/, "");
    const value = +token;
    if (!values.includes(value)) continue;
    const line = plain.slice(0, m.index ?? 0).split("\n").length;
    found.push(`${path}:${line}: ${m[0]}`);
  }
  return found;
}

describe("Rate_Literal_Scan on in-memory sources", () => {
  const bad = ["export const brokerage = 20.6;", "const x = 0.1;"].join("\n");

  it("reports a rate literal with its path, line and value", () => {
    expect(scanRateLiterals("a.ts", bad, RATE_VALUES)).toEqual(["a.ts:1: 20.6", "a.ts:2: 0.1"]);
  });

  it("passes a clean source", () => {
    const clean = "const n = 0;\nconst m = 1;\nconst cents = 100;\nconst k = 7;";
    expect(scanRateLiterals("a.ts", clean, RATE_VALUES)).toEqual([]);
  });

  it("ignores a literal that is only in a comment", () => {
    const text = "// the rate is 20.6\n/* 0.1 and\n 9.79 */\nconst k = 7;";
    expect(scanRateLiterals("a.ts", text, RATE_VALUES)).toEqual([]);
  });

  it("ignores a literal that is only in a string", () => {
    const text = 'const a = "20.6";\nconst b = \'0.1\';\nconst c = `9.79`;';
    expect(scanRateLiterals("a.ts", text, RATE_VALUES)).toEqual([]);
  });

  it("reports an expected money amount written as a number that equals a rate value", () => {
    const text = "expect(total).toBe(20.6);";
    expect(scanRateLiterals("a.ts", text, RATE_VALUES)).toEqual(["a.ts:1: 20.6"]);
  });

  it("passes the same amount written as a string through displayNumber", () => {
    const text = 'expect(displayNumber(total, 2)).toBe("20.60");';
    expect(scanRateLiterals("a.ts", text, RATE_VALUES)).toEqual([]);
  });

  it("keeps the line number after a multi-line string", () => {
    const text = "const s = `a\nb`;\nconst r = 18;";
    expect(scanRateLiterals("a.ts", text, RATE_VALUES)).toEqual(["a.ts:3: 18"]);
  });

  it("matches by value, so an exponent form is reported too", () => {
    expect(scanRateLiterals("a.ts", "const r = 1.95e-4;", RATE_VALUES)).toEqual(["a.ts:1: 1.95e-4"]);
  });
});

describe("Rate_Literal_Scan on the real files", () => {
  const repoRoot = fileURLToPath(new URL("../../", import.meta.url)).replace(/\\/g, "/");
  const appDir = `${repoRoot}apps/trade-checker/`;
  const testDir = `${repoRoot}tests/trade-checker/`;

  const listed = (dir: string): string[] =>
    walkFiles(dir).filter((f) => !/(^|\/)(node_modules|dist)\//.test(f));

  const appFiles = listed(appDir).filter((f) => f !== "fees/rates.ts");
  const testFiles = listed(testDir).filter((f) => f !== "rate-table.test.ts");

  it("reads the Rate_File and at least one other file", () => {
    expect(listed(appDir)).toContain("fees/rates.ts");
    expect(listed(testDir)).toContain("rate-table.test.ts");
    expect(appFiles.length + testFiles.length).toBeGreaterThan(0);
    expect(RATE_VALUES.length).toBeGreaterThan(0);
  });

  it("finds no rate literal outside the Rate_File", () => {
    const hits: string[] = [];
    for (const f of appFiles) hits.push(...scanRateLiterals(`apps/trade-checker/${f}`, readFileSync(appDir + f, "utf8"), RATE_VALUES));
    for (const f of testFiles) hits.push(...scanRateLiterals(`tests/trade-checker/${f}`, readFileSync(testDir + f, "utf8"), RATE_VALUES));
    expect(hits).toEqual([]);
  });
});

describe("grid-guard", () => {
  // Every value in the Rate_File, except 0 and 1.
  const rateValues = new Set<number>(RATE_ENTRIES.map((e) => e.value as number).filter((v) => v !== 0 && v !== 1));

  const constants: ReadonlyArray<readonly [string, readonly unknown[]]> = [
    ["PRICE_DIVISOR", [PRICE_DIVISOR]],
    ["SETTING_DIVISOR", [SETTING_DIVISOR]],
    ["SHARE_COUNTS", SHARE_COUNTS],
    ["BUY_NUMERATORS", BUY_NUMERATORS],
    ["SELL_NUMERATORS", SELL_NUMERATORS],
    ["SETTINGS_ROWS", SETTINGS_ROWS.flat()],
    ["BAD_NUMBERS", BAD_NUMBERS],
  ];

  it("reads at least one rate value to compare against", () => {
    expect(rateValues.size).toBeGreaterThan(0);
  });

  for (const [name, members] of constants) {
    it(`${name} holds no rate value`, () => {
      const clashes = members.filter((m) => typeof m === "number" && rateValues.has(m));
      expect(clashes, `${name} equals a rate value: ${clashes.join(", ")}`).toEqual([]);
    });
  }

  it("grid prices hold no rate value", () => {
    const prices = [...BUY_NUMERATORS, ...SELL_NUMERATORS].map((n) => gridPrice(n));
    const clashes = prices.filter((p) => rateValues.has(p));
    expect(clashes, `grid prices equal a rate value: ${clashes.join(", ")}`).toEqual([]);
  });

  it("grid settings hold no rate value", () => {
    const fields = SETTINGS_ROWS.flatMap((row) => Object.values(gridSettings(row)) as unknown[]);
    const clashes = fields.filter((f) => typeof f === "number" && rateValues.has(f));
    expect(clashes, `grid settings equal a rate value: ${clashes.join(", ")}`).toEqual([]);
  });
});
