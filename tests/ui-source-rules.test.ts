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

  test("ui. literals outside ui-keys.ts are exactly UI_KEYS", () => {
    const used = new Set<string>();
    for (const file of files) {
      if (file === "ui-keys.ts") continue;
      for (const key of uiKeyLiterals(read(file))) used.add(key);
    }
    expect(used).toEqual(new Set(UI_KEYS));
  });
});
