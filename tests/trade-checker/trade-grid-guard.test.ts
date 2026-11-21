import { describe, expect, it } from "vitest";
import { RATE_ENTRIES } from "../../apps/trade-checker/fees/rates";
import * as grid from "./helpers/trade-grid";

// Every value in the Rate_File, except 0 and 1.
const RATE_VALUES: ReadonlySet<number> = new Set<number>(
  RATE_ENTRIES.map((entry): number => entry.value).filter((v) => v !== 0 && v !== 1),
);

interface Clash {
  readonly exportName: string;
  readonly path: string;
  readonly value: number;
}

/** Walks arrays and objects recursively, skips functions, and collects every number with its path. */
function collectNumbers(value: unknown, path: string, out: { path: string; value: number }[], seen: Set<object>): void {
  if (typeof value === "number") {
    out.push({ path, value });
    return;
  }
  if (typeof value !== "object" || value === null) return;
  if (seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectNumbers(item, `${path}[${index}]`, out, seen));
    return;
  }
  for (const [key, item] of Object.entries(value)) {
    collectNumbers(item, `${path}.${key}`, out, seen);
  }
}

/** Finds every number in the exports that equals a rate value. */
function findClashes(exportsObject: Readonly<Record<string, unknown>>, rateValues: ReadonlySet<number>): Clash[] {
  const clashes: Clash[] = [];
  for (const [exportName, exported] of Object.entries(exportsObject)) {
    if (typeof exported === "function") continue;
    const numbers: { path: string; value: number }[] = [];
    collectNumbers(exported, exportName, numbers, new Set<object>());
    for (const found of numbers) {
      if (rateValues.has(found.value)) clashes.push({ exportName, path: found.path, value: found.value });
    }
  }
  return clashes;
}

const describeClash = (c: Clash): string =>
  `export "${c.exportName}" has ${c.value} at path ${c.path}, which equals a rate value`;

describe("trade-grid guard", () => {
  it("finds no number in any trade-grid export that equals a rate value", () => {
    expect(RATE_VALUES.size).toBeGreaterThan(0);
    const clashes = findClashes(grid, RATE_VALUES).map(describeClash);
    expect(clashes).toEqual([]);
  });

  it("drops no rate value from the set it compares against", () => {
    // Count distinct values by sorting and comparing neighbours, not with a Set.
    const sorted = RATE_ENTRIES.map((entry): number => entry.value)
      .filter((v) => v !== 0 && v !== 1)
      .sort((a, b) => a - b);
    const distinct = sorted.filter((v, i) => i === 0 || v !== sorted[i - 1]).length;
    expect(distinct).toBeGreaterThan(0);
    expect(RATE_VALUES.size).toBe(distinct);
  });

  it("catches a clash in an in-memory bad export", () => {
    const bad = { BAD_VALUES: { stop: [5, 7, 123.456] }, fn: () => 123.456 };
    const clashes = findClashes(bad, new Set([123.456]));
    expect(clashes.map(describeClash)).toEqual([
      'export "BAD_VALUES" has 123.456 at path BAD_VALUES.stop[2], which equals a rate value',
    ]);
  });

  it("passes a clean in-memory export and ignores 0 and 1", () => {
    const clean = { CLEAN: { stop: [5, 7, 45], nested: [{ a: 100 }] } };
    expect(findClashes(clean, new Set([123.456]))).toEqual([]);
    expect(RATE_VALUES.has(0)).toBe(false);
    expect(RATE_VALUES.has(1)).toBe(false);
  });
});
