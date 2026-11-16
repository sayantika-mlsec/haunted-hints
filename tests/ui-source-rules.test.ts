import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { UI_KEYS } from "skeleton/react";
import {
  scanBannedCalls,
  scanForbiddenTerms,
  scanSource,
  uiKeyLiterals,
  walkFiles,
  zoneOf,
} from "./helpers/scan";

// ---------------------------------------------------------------------------
// Scanners on in-memory strings
// ---------------------------------------------------------------------------

describe("scanBannedCalls: number formatting and rounding are offences", () => {
  const cases: Array<[string, string, string]> = [
    ["parseFloat(x)", "parseFloat(x)", "parseFloat"],
    ["Number(x)", "Number(x)", "Number("],
    // Number.isFinite(x) is caught through the word isFinite.
    ["Number.isFinite(x)", "Number.isFinite(x)", "isFinite"],
    ["x.toFixed(2)", "x.toFixed(2)", "toFixed"],
    ["Math.round(x)", "Math.round(x)", "Math.round"],
    ["Intl.NumberFormat", "new Intl.NumberFormat()", "Intl.NumberFormat"],
  ];

  test.each(cases)("%s", (_label, text, name) => {
    // One banned name in a one-line source gives exactly one report line.
    expect(scanBannedCalls("skeleton/src/ui/a.tsx", text)).toEqual([`skeleton/src/ui/a.tsx: ${name}`]);
  });

  test("displayNumber(x, 2) is clean", () => {
    expect(scanBannedCalls("skeleton/src/ui/a.tsx", "displayNumber(x, 2)")).toEqual([]);
  });

  test("--hh-color-text in a string has no banned call", () => {
    expect(scanBannedCalls("skeleton/src/ui/a.tsx", `const v = "--hh-color-text";`)).toEqual([]);
  });
});

describe("scanForbiddenTerms: raw text, line by line", () => {
  test("highlight in a comment is an offence with line number and term", () => {
    // Line 1 is code, line 2 is the comment: "highlight" contains "light".
    const text = "const a = 1;\n// highlight";
    expect(scanForbiddenTerms("skeleton/src/ui/a.tsx", text)).toEqual(["skeleton/src/ui/a.tsx:2: light"]);
  });

  test("text without a forbidden term is clean", () => {
    expect(scanForbiddenTerms("skeleton/src/ui/a.tsx", `const v = "--hh-text";`)).toEqual([]);
  });
});

describe("uiKeyLiterals", () => {
  test("finds a ui. key in a string", () => {
    expect(uiKeyLiterals(`const k = "ui.a.b";`)).toEqual(["ui.a.b"]);
  });

  test("does not find a ui. key in a comment", () => {
    expect(uiKeyLiterals(`// "ui.a.b"\n/* "ui.c.d" */`)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// The real UI files
// ---------------------------------------------------------------------------

const uiDir = fileURLToPath(new URL("../skeleton/src/ui/", import.meta.url));
const files = walkFiles(uiDir);
const read = (file: string): string => readFileSync(uiDir + file, "utf8");

describe("skeleton/src/ui obeys the UI source rules", () => {
  test("there are UI files to scan", () => {
    expect(files).toContain("index.ts");
    expect(files).toContain("ui-keys.ts");
  });

  test.each(files)("%s: no banned call", (file) => {
    expect(scanBannedCalls(`skeleton/src/ui/${file}`, read(file))).toEqual([]);
  });

  test.each(files)("%s: no forbidden term", (file) => {
    expect(scanForbiddenTerms(`skeleton/src/ui/${file}`, read(file))).toEqual([]);
  });

  test.each(files)("%s: scanSource reports nothing", (file) => {
    expect(scanSource(`skeleton/src/ui/${file}`, read(file))).toEqual([]);
  });

  test.each(files)("%s: no style attribute", (file) => {
    expect(/\bstyle\s*=/.test(read(file))).toBe(false);
  });

  test(
    "Feature: shared-ui, Property 1: UI keys are complete, consistent, and collision-free (literal set)",
    { timeout: 120_000 },
    () => {
      // Validates: Requirements 5.6, 5.7
      // ui. string literals outside ui-keys.ts are exactly UI_KEYS.
      const used = new Set<string>();
      for (const file of files) {
        if (file === "ui-keys.ts") continue;
        for (const key of uiKeyLiterals(read(file))) used.add(key);
      }
      expect(used).toEqual(new Set(UI_KEYS));
    },
  );
});

// ---------------------------------------------------------------------------
// Property 2: every source file follows its zone's rules
// ---------------------------------------------------------------------------

const srcDir = fileURLToPath(new URL("../skeleton/src/", import.meta.url));
const srcFiles = walkFiles(srcDir);

describe("skeleton/src zone rules", () => {
  test(
    "Feature: shared-ui, Property 2: Every source file follows its zone's rules",
    { timeout: 120_000 },
    () => {
      // Validates: Requirements 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 4.5, 4.7, 16.1, 17.1, 17.4, 18.18
      expect(srcFiles.length).toBeGreaterThan(0);
      // An empty zone must not pass. Zones come from zoneOf in helpers/scan.ts.
      const uiCount = srcFiles.filter((f) => zoneOf(`skeleton/src/${f}`) === "ui").length;
      const coreCount = srcFiles.filter((f) => zoneOf(`skeleton/src/${f}`) === "core").length;
      expect(uiCount, "zone walk found no files under skeleton/src/ui/ (UI zone is empty)").toBeGreaterThan(0);
      expect(coreCount, "zone walk found no Engine_Core files in skeleton/src/ (Engine_Core zone is empty)").toBeGreaterThan(0);
      const offences: string[] = [];
      for (const file of srcFiles) {
        const path = `skeleton/src/${file}`;
        const text = readFileSync(srcDir + file, "utf8");
        offences.push(...scanSource(path, text));
        if (file.startsWith("ui/")) {
          offences.push(...scanBannedCalls(path, text));
          offences.push(...scanForbiddenTerms(path, text));
        }
      }
      expect(offences).toEqual([]);
    },
  );
});
