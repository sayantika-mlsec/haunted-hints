import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { scanBannedCalls, strip, walkFiles } from "../helpers/scan";

// Every .ts file under apps/trade-checker/src is scanned for rounding and
// number-formatting calls, and for any use of Math. No file is exempt, the
// Rounding_Module included.

/** Reports "<path>: Math." when the code (comments and strings removed) uses any Math member. */
function scanMathCalls(path: string, text: string): string[] {
  const { code } = strip(text);
  return /(?<![\w$.])Math\s*\./.test(code) ? [`${path.replace(/\\/g, "/")}: Math.`] : [];
}

describe("rounding-calls scan on in-memory sources", () => {
  it("reports Math.ceil", () => {
    const bad = "export const up = (x: number): number => Math.ceil(x);";
    expect(scanBannedCalls("a.ts", bad)).toEqual(["a.ts: Math.ceil"]);
  });

  it("reports toFixed", () => {
    const bad = "export const text = (x: number): string => x.toFixed(2);";
    expect(scanBannedCalls("a.ts", bad)).toEqual(["a.ts: toFixed"]);
  });

  it("scanMathCalls reports Math.trunc", () => {
    const bad = "export const cut = (x: number): number => Math.trunc(x);";
    expect(scanMathCalls("a.ts", bad)).toEqual(["a.ts: Math."]);
  });

  it("scanMathCalls passes a source with no Math", () => {
    const clean = "export const twice = (x: bigint): bigint => x * 2n;";
    expect(scanMathCalls("a.ts", clean)).toEqual([]);
  });

  it("scanBannedCalls reports a bare Number(x)", () => {
    const bad = "export const num = (x: string): number => Number(x);";
    expect(scanBannedCalls("a.ts", bad)).toEqual(["a.ts: Number("]);
  });

  it("scanBannedCalls reports nothing for a source that calls isFiniteNumber(x)", () => {
    const clean = "export const ok = (x: unknown): boolean => isFiniteNumber(x);";
    expect(scanBannedCalls("a.ts", clean)).toEqual([]);
  });

  it("passes a source that uses BigInt arithmetic", () => {
    // Working: (7n + 99n) / 100n = 1n, a ceiling to a whole unit with no Math call.
    const clean = "export const ceilDiv = (a: bigint): bigint => (a + 99n) / 100n;";
    expect(scanBannedCalls("a.ts", clean)).toEqual([]);
  });
});

describe("rounding-calls scan on the real files", () => {
  const repoRoot = fileURLToPath(new URL("../../", import.meta.url)).replace(/\\/g, "/");
  const srcDir = `${repoRoot}apps/trade-checker/src/`;
  const files = walkFiles(srcDir).filter((f) => f.endsWith(".ts") && !/(^|\/)(node_modules|dist)\//.test(f));

  it("scans at least one file, the Rounding_Module included", () => {
    expect(files.length).toBeGreaterThan(0);
    expect(files).toContain("rounding.ts");
  });

  it("finds no banned call in any file", () => {
    const hits: string[] = [];
    for (const f of files) hits.push(...scanBannedCalls(`apps/trade-checker/src/${f}`, readFileSync(srcDir + f, "utf8")));
    expect(hits).toEqual([]);
  });

  it("finds no Math call in any file", () => {
    const hits: string[] = [];
    for (const f of files) hits.push(...scanMathCalls(`apps/trade-checker/src/${f}`, readFileSync(srcDir + f, "utf8")));
    expect(hits).toEqual([]);
  });
});
